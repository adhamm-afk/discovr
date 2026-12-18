import { Readable } from 'stream';
import {
  and,
  eq,
  gt,
  isNull,
} from 'drizzle-orm';
import {
  db,
  placesTable,
  reviewPhotosTable,
  reviewsTable,
  uploadIntentsTable,
} from '@workspace/db';
import {
  RequestUploadUrlBody,
  RequestUploadUrlResponse,
} from '@workspace/api-zod';
import { Router, type IRouter, type Request, type Response } from 'express';

import { isAdminEmail } from '../lib/adminAccess';
import {
  ObjectNotFoundError,
  ObjectStorageService,
} from '../lib/objectStorage';

const router: IRouter = Router();
const objectStorageService = new ObjectStorageService();
const UPLOAD_PATH_PATTERN = /^\/objects\/uploads\/[a-f0-9-]{36}$/i;
const OBJECT_PATH_PATTERN = /^\/objects\/(?:uploads|review-photos)\/[a-f0-9-]{36}$/i;
const MAX_REVIEW_PHOTO_BYTES = 5 * 1024 * 1024;

function hasAuthenticatedSession(
  req: Request,
): req is Request & { isAuthenticated: () => boolean } {
  if (
    !('isAuthenticated' in req) ||
    typeof req.isAuthenticated !== 'function'
  ) {
    return false;
  }

  return req.isAuthenticated();
}

/**
 * POST /storage/uploads/request-url
 *
 * Request a presigned URL for file upload.
 * The client sends JSON metadata (name, size, contentType) — NOT the file.
 * Then uploads the file directly to the returned presigned URL.
 * Requires auth middleware so public callers cannot mint write-capable URLs.
 */
router.post(
  '/storage/uploads/request-url',
  async (req: Request, res: Response) => {
    if (!hasAuthenticatedSession(req)) {
      res.status(401).json({ error: 'Unauthorized' });

      return;
    }

    const parsed = RequestUploadUrlBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Missing or invalid required fields' });
      return;
    }

    try {
      const { name, size, contentType } = parsed.data;
      if (
        size > MAX_REVIEW_PHOTO_BYTES ||
        !['image/jpeg', 'image/png', 'image/webp'].includes(contentType)
      ) {
        res.status(400).json({ error: 'Only supported images up to 5 MB are allowed.' });
        return;
      }
      const now = new Date();
      const outstandingUploads = await db
        .select({ objectPath: uploadIntentsTable.objectPath })
        .from(uploadIntentsTable)
        .where(
          and(
            eq(uploadIntentsTable.userId, req.user!.id),
            isNull(uploadIntentsTable.attachedAt),
            gt(uploadIntentsTable.expiresAt, now),
          ),
        )
        .limit(9);
      if (outstandingUploads.length >= 9) {
        res.status(429).json({
          error: 'Finish or retry your existing photo uploads before adding more.',
        });
        return;
      }

      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      const objectPath =
        objectStorageService.normalizeObjectEntityPath(uploadURL);
      if (!UPLOAD_PATH_PATTERN.test(objectPath)) {
        res.status(500).json({ error: 'A safe upload path could not be created.' });
        return;
      }
      await db.insert(uploadIntentsTable).values({
        objectPath,
        userId: req.user!.id,
        contentType,
        sizeBytes: size,
        expiresAt: new Date(now.getTime() + 15 * 60 * 1000),
      });

      res.json(
        RequestUploadUrlResponse.parse({
          uploadURL,
          objectPath,
          metadata: { name, size, contentType },
        }),
      );
    } catch (error) {
      req.log.error({ err: error }, 'Error generating upload URL');
      res.status(500).json({ error: 'Failed to generate upload URL' });
    }
  },
);

/**
 * GET /storage/public-objects/*
 *
 * Serve public assets from PUBLIC_OBJECT_SEARCH_PATHS.
 * These are unconditionally public — no authentication or ACL checks.
 * IMPORTANT: Always provide this endpoint when object storage is set up.
 */
router.get(
  '/storage/public-objects/*filePath',
  async (req: Request, res: Response) => {
    try {
      const raw = req.params.filePath;
      const filePath = Array.isArray(raw) ? raw.join('/') : raw;
      const file = await objectStorageService.searchPublicObject(filePath);
      if (!file) {
        res.status(404).json({ error: 'File not found' });
        return;
      }

      const response = await objectStorageService.downloadObject(file);

      res.status(response.status);
      response.headers.forEach((value, key) => res.setHeader(key, value));

      if (response.body) {
        const nodeStream = Readable.fromWeb(
          response.body as ReadableStream<Uint8Array>,
        );
        nodeStream.pipe(res);
      } else {
        res.end();
      }
    } catch (error) {
      req.log.error({ err: error }, 'Error serving public object');
      res.status(500).json({ error: 'Failed to serve public object' });
    }
  },
);

/**
 * GET /storage/objects/*
 *
 * Serve object entities from PRIVATE_OBJECT_DIR.
 * These are served from a separate path from /public-objects and can optionally
 * be protected with authentication or ACL checks based on the use case.
 */
router.get('/storage/objects/*path', async (req: Request, res: Response) => {
  try {
    const raw = req.params.path;
    const wildcardPath = Array.isArray(raw) ? raw.join('/') : raw;
    const objectPath = `/objects/${wildcardPath}`;
    if (!OBJECT_PATH_PATTERN.test(objectPath)) {
      res.status(404).json({ error: 'File not found' });
      return;
    }

    const [photo] = await db
      .select({
        uploaderId: reviewPhotosTable.userId,
        visibility: reviewsTable.visibility,
        placeActive: placesTable.isActive,
      })
      .from(reviewPhotosTable)
      .innerJoin(reviewsTable, eq(reviewPhotosTable.reviewId, reviewsTable.id))
      .innerJoin(placesTable, eq(reviewsTable.placeId, placesTable.id))
      .where(eq(reviewPhotosTable.objectPath, objectPath))
      .limit(1);
    const userId = req.isAuthenticated() ? req.user?.id : undefined;
    const isAdmin = req.isAuthenticated() && isAdminEmail(req.user?.email);
    if (photo) {
      const isPublic =
        photo.visibility === 'published' && photo.placeActive;
      const isOwner = userId === photo.uploaderId;
      if (!isPublic && !isOwner && !isAdmin) {
        res.status(403).json({ error: 'This photo is not available.' });
        return;
      }
    } else {
      const [intent] = await db
        .select({ userId: uploadIntentsTable.userId })
        .from(uploadIntentsTable)
        .where(
          and(
            eq(uploadIntentsTable.objectPath, objectPath),
            gt(uploadIntentsTable.expiresAt, new Date()),
            isNull(uploadIntentsTable.attachedAt),
          ),
        )
        .limit(1);
      const isOwner = userId === intent?.userId;
      if (!intent || (!isOwner && !isAdmin)) {
        res.status(404).json({ error: 'File not found' });
        return;
      }
    }

    const objectFile =
      await objectStorageService.getObjectEntityFile(objectPath);

    const response = await objectStorageService.downloadObject(objectFile);

    res.status(response.status);
    response.headers.forEach((value, key) => res.setHeader(key, value));
    // Recheck visibility on every request so moderation revokes photo access.
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");

    if (response.body) {
      const nodeStream = Readable.fromWeb(
        response.body as ReadableStream<Uint8Array>,
      );
      nodeStream.pipe(res);
    } else {
      res.end();
    }
  } catch (error) {
    if (error instanceof ObjectNotFoundError) {
      res.status(404).json({ error: 'Object not found' });
      return;
    }
    req.log.error({ err: error }, 'Error serving object');
    res.status(500).json({ error: 'Failed to serve object' });
  }
});

export default router;
