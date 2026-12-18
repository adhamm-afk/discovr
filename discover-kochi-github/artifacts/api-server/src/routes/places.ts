import {
  and,
  asc,
  desc,
  eq,
  gt,
  inArray,
  isNull,
} from "drizzle-orm";
import {
  CreatePlaceReviewBody,
  CreatePlaceReviewResponse,
  GetPlaceParams,
  GetPlaceResponse,
  ListPlacesResponse,
} from "@workspace/api-zod";
import {
  db,
  placesTable,
  reviewPhotosTable,
  reviewsTable,
  uploadIntentsTable,
  usersTable,
} from "@workspace/db";
import { randomUUID } from "node:crypto";
import { Router, type IRouter, type Request, type Response } from "express";
import { ObjectNotFoundError, ObjectStorageService } from "../lib/objectStorage";
import { finalizeReviewPhoto, InvalidReviewPhotoError } from "../lib/finalizeReviewPhoto";

const router: IRouter = Router();
const objectStorage = new ObjectStorageService();
const PUBLIC_REVIEW_VISIBILITIES = ["published"] as const;
const OBJECT_PATH_PATTERN = /^\/objects\/uploads\/[a-f0-9-]{36}$/i;

function displayName(firstName: string | null | undefined): string {
  return firstName?.trim() || "Local visitor";
}

async function getPhotoMap(reviewIds: string[]) {
  const photosByReview = new Map<
    string,
    Array<{
      id: string;
      objectPath: string;
      contentType: string;
      sizeBytes: number;
      displayOrder: number;
    }>
  >();
  if (!reviewIds.length) return photosByReview;

  const photos = await db
    .select()
    .from(reviewPhotosTable)
    .where(inArray(reviewPhotosTable.reviewId, reviewIds))
    .orderBy(asc(reviewPhotosTable.displayOrder), asc(reviewPhotosTable.createdAt));

  for (const photo of photos) {
    const list = photosByReview.get(photo.reviewId) ?? [];
    list.push({
      id: photo.id,
      objectPath: photo.objectPath,
      contentType: photo.contentType,
      sizeBytes: photo.sizeBytes,
      displayOrder: photo.displayOrder,
    });
    photosByReview.set(photo.reviewId, list);
  }
  return photosByReview;
}

async function getReviewRows(placeId?: string) {
  return db
    .select({ review: reviewsTable, user: usersTable, place: placesTable })
    .from(reviewsTable)
    .innerJoin(usersTable, eq(reviewsTable.userId, usersTable.id))
    .innerJoin(placesTable, eq(reviewsTable.placeId, placesTable.id))
    .where(
      placeId
        ? and(
            eq(reviewsTable.placeId, placeId),
            inArray(reviewsTable.visibility, [...PUBLIC_REVIEW_VISIBILITIES]),
          )
        : inArray(reviewsTable.visibility, [...PUBLIC_REVIEW_VISIBILITIES]),
    )
    .orderBy(desc(reviewsTable.createdAt));
}

function mapReview(
  row: Awaited<ReturnType<typeof getReviewRows>>[number],
  photos: Awaited<ReturnType<typeof getPhotoMap>>,
) {
  return {
    id: row.review.id,
    placeId: row.review.placeId,
    placeName: row.place.name,
    authorName: displayName(row.user.firstName),
    rating: row.review.rating,
    body: row.review.body,
    visibility: row.review.visibility,
    checkedAt: row.review.checkedAt,
    photos: photos.get(row.review.id) ?? [],
    createdAt: row.review.createdAt,
  };
}

function getUserId(req: Request): string | null {
  return req.isAuthenticated() ? req.user.id : null;
}

router.get("/places", async (req: Request, res: Response) => {
  try {
    const places = await db
      .select()
      .from(placesTable)
      .where(eq(placesTable.isActive, true))
      .orderBy(asc(placesTable.name));
    const ratings = await db
      .select({
        placeId: reviewsTable.placeId,
        rating: reviewsTable.rating,
      })
      .from(reviewsTable)
      .where(inArray(reviewsTable.visibility, [...PUBLIC_REVIEW_VISIBILITIES]));
    const totals = new Map<string, { sum: number; count: number }>();
    for (const review of ratings) {
      const current = totals.get(review.placeId) ?? { sum: 0, count: 0 };
      current.sum += review.rating;
      current.count += 1;
      totals.set(review.placeId, current);
    }

    res.json(
      ListPlacesResponse.parse(
        places.map((place) => {
          const total = totals.get(place.id);
          return {
            ...place,
            averageRating: total ? total.sum / total.count : null,
            reviewCount: total?.count ?? 0,
          };
        }),
      ),
    );
  } catch (error) {
    req.log.error({ err: error }, "Failed to list places");
    res.status(500).json({ error: "Places could not be loaded." });
  }
});

router.get("/places/:id", async (req: Request, res: Response) => {
  const parsedParams = GetPlaceParams.safeParse(req.params);
  if (!parsedParams.success) {
    res.status(400).json({ error: "Invalid place." });
    return;
  }

  try {
    const [place] = await db
      .select()
      .from(placesTable)
      .where(
        and(
          eq(placesTable.id, parsedParams.data.id),
          eq(placesTable.isActive, true),
        ),
      )
      .limit(1);
    if (!place) {
      res.status(404).json({ error: "Place not found." });
      return;
    }

    const reviewRows = await getReviewRows(place.id);
    const photos = await getPhotoMap(reviewRows.map((row) => row.review.id));
    const reviews = reviewRows.map((row) => mapReview(row, photos));
    const averageRating = reviews.length
      ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
      : null;

    res.json(
      GetPlaceResponse.parse({
        place,
        averageRating,
        reviewCount: reviews.length,
        reviews,
      }),
    );
  } catch (error) {
    req.log.error({ err: error }, "Failed to load place");
    res.status(500).json({ error: "Place details could not be loaded." });
  }
});

router.post("/places/:id/reviews", async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) {
    res.status(401).json({ error: "Sign in to write a review." });
    return;
  }

  const parsedParams = GetPlaceParams.safeParse(req.params);
  const parsedBody = CreatePlaceReviewBody.safeParse(req.body);
  if (!parsedParams.success || !parsedBody.success) {
    res.status(400).json({ error: "Check the review details and try again." });
    return;
  }

  const { objectPaths, rating, body } = parsedBody.data;
  if (
    new Set(objectPaths).size !== objectPaths.length ||
    objectPaths.some((path) => !OBJECT_PATH_PATTERN.test(path))
  ) {
    res.status(400).json({ error: "One or more uploaded photos are invalid." });
    return;
  }

  const finalizedPhotos: Awaited<ReturnType<typeof finalizeReviewPhoto>>[] = [];
  let reviewSaved = false;
  try {
    const [place] = await db
      .select({ id: placesTable.id })
      .from(placesTable)
      .where(
        and(
          eq(placesTable.id, parsedParams.data.id),
          eq(placesTable.isActive, true),
        ),
      )
      .limit(1);
    if (!place) {
      res.status(404).json({ error: "Place not found." });
      return;
    }

    const existing = await db
      .select({ id: reviewsTable.id })
      .from(reviewsTable)
      .where(
        and(
          eq(reviewsTable.placeId, place.id),
          eq(reviewsTable.userId, userId),
        ),
      )
      .limit(1);
    if (existing.length) {
      res.status(409).json({ error: "You have already reviewed this place." });
      return;
    }

    const now = new Date();
    const uploadIntents = objectPaths.length
      ? await db
          .select()
          .from(uploadIntentsTable)
          .where(
            and(
              inArray(uploadIntentsTable.objectPath, objectPaths),
              eq(uploadIntentsTable.userId, userId),
              isNull(uploadIntentsTable.attachedAt),
              gt(uploadIntentsTable.expiresAt, now),
            ),
          )
      : [];
    if (uploadIntents.length !== objectPaths.length) {
      res.status(400).json({ error: "One or more photo uploads have expired." });
      return;
    }

    const intentByPath = new Map(
      uploadIntents.map((intent) => [intent.objectPath, intent]),
    );
    for (const objectPath of objectPaths) {
      const intent = intentByPath.get(objectPath);
      if (!intent) {
        res.status(400).json({ error: "One or more photo uploads are invalid." });
        return;
      }
      const file = await objectStorage.getObjectEntityFile(objectPath);
      finalizedPhotos.push(await finalizeReviewPhoto(file, intent));
    }

    const reviewId = randomUUID();
    await db.transaction(async (tx) => {
      await tx.insert(reviewsTable).values({
        id: reviewId,
        placeId: place.id,
        userId,
        rating,
        body: body.trim(),
        visibility: "published",
      });

      if (objectPaths.length) {
        await tx.insert(reviewPhotosTable).values(
          objectPaths.map((objectPath, displayOrder) => {
            const intent = intentByPath.get(objectPath)!;
            return {
              reviewId,
              userId,
              objectPath: finalizedPhotos[displayOrder].objectPath,
              contentType: intent.contentType,
              sizeBytes: intent.sizeBytes,
              displayOrder,
            };
          }),
        );
        await tx
          .update(uploadIntentsTable)
          .set({ attachedAt: now })
          .where(inArray(uploadIntentsTable.objectPath, objectPaths));
      }
    });
    reviewSaved = true;

    const reviewRows = await getReviewRows(place.id);
    const createdRow = reviewRows.find((row) => row.review.id === reviewId);
    if (!createdRow) {
      res.status(500).json({ error: "Review was saved but could not be read." });
      return;
    }
    const photos = await getPhotoMap([reviewId]);
    res
      .status(201)
      .json(
        CreatePlaceReviewResponse.parse(mapReview(createdRow, photos)),
      );
  } catch (error) {
    if (error instanceof InvalidReviewPhotoError) {
      res.status(400).json({ error: error.message });
      return;
    }
    if (error instanceof ObjectNotFoundError) {
      res.status(400).json({ error: "A photo upload could not be found." });
      return;
    }
    const databaseCode =
      typeof error === "object" && error !== null && "code" in error
        ? String(error.code)
        : "";
    if (databaseCode === "23505") {
      res.status(409).json({ error: "You have already reviewed this place." });
      return;
    }
    req.log.error({ err: error }, "Failed to create place review");
    res.status(500).json({ error: "Your review could not be published." });
  } finally {
    if (!reviewSaved) {
      await Promise.all(
        finalizedPhotos.map(({ file }) =>
          file.delete({ ignoreNotFound: true }).catch((error: unknown) => {
            req.log.error({ err: error }, "Failed to clean up unpublished photo");
          }),
        ),
      );
    }
  }
});

export default router;
