import {
  asc,
  count,
  desc,
  eq,
  inArray,
} from "drizzle-orm";
import {
  ListAdminPlacesResponse,
  ListAdminReviewsResponse,
  ModerateAdminReviewBody,
  ModerateAdminReviewParams,
  ModerateAdminReviewResponse,
  RemoveAdminPlaceParams,
  RemoveAdminReviewPhotoParams,
  UpdateAdminPlaceBody,
  UpdateAdminPlaceParams,
  UpdateAdminPlaceResponse,
  VerifyAdminPlaceBody,
  VerifyAdminPlaceParams,
  VerifyAdminPlaceResponse,
} from "@workspace/api-zod";
import {
  db,
  placesTable,
  reviewPhotosTable,
  reviewsTable,
  usersTable,
} from "@workspace/db";
import { Router, type IRouter, type Request, type Response } from "express";
import { requireAdmin } from "../lib/adminAccess";
import { ObjectNotFoundError, ObjectStorageService } from "../lib/objectStorage";

const router: IRouter = Router();
const objectStorage = new ObjectStorageService();

async function getAdminPlace(id: string) {
  const [row] = await db
    .select({ place: placesTable, reviewCount: count(reviewsTable.id) })
    .from(placesTable)
    .leftJoin(reviewsTable, eq(placesTable.id, reviewsTable.placeId))
    .where(eq(placesTable.id, id))
    .groupBy(placesTable.id)
    .limit(1);
  return row ? { ...row.place, reviewCount: Number(row.reviewCount) } : null;
}

async function getAdminReviews() {
  const rows = await db
    .select({ review: reviewsTable, user: usersTable, place: placesTable })
    .from(reviewsTable)
    .innerJoin(usersTable, eq(reviewsTable.userId, usersTable.id))
    .innerJoin(placesTable, eq(reviewsTable.placeId, placesTable.id))
    .orderBy(desc(reviewsTable.createdAt));
  const reviewIds = rows.map((row) => row.review.id);
  const photoRows = reviewIds.length
    ? await db
        .select()
        .from(reviewPhotosTable)
        .where(inArray(reviewPhotosTable.reviewId, reviewIds))
        .orderBy(asc(reviewPhotosTable.displayOrder))
    : [];
  const photosByReview = new Map<string, typeof photoRows>();
  for (const photo of photoRows) {
    photosByReview.set(photo.reviewId, [
      ...(photosByReview.get(photo.reviewId) ?? []),
      photo,
    ]);
  }
  return rows.map(({ review, user, place }) => ({
    id: review.id,
    placeId: review.placeId,
    placeName: place.name,
    authorName: user.firstName?.trim() || "Local visitor",
    rating: review.rating,
    body: review.body,
    visibility: review.visibility,
    checkedAt: review.checkedAt,
    photos: (photosByReview.get(review.id) ?? []).map((photo) => ({
      id: photo.id,
      objectPath: photo.objectPath,
      contentType: photo.contentType,
      sizeBytes: photo.sizeBytes,
      displayOrder: photo.displayOrder,
    })),
    createdAt: review.createdAt,
  }));
}

router.use("/admin", requireAdmin);

router.get("/admin/places", async (req: Request, res: Response) => {
  try {
    const rows = await db
      .select({ place: placesTable, reviewCount: count(reviewsTable.id) })
      .from(placesTable)
      .leftJoin(reviewsTable, eq(placesTable.id, reviewsTable.placeId))
      .groupBy(placesTable.id)
      .orderBy(asc(placesTable.name));
    res.json(
      ListAdminPlacesResponse.parse(
        rows.map((row) => ({
          ...row.place,
          reviewCount: Number(row.reviewCount),
        })),
      ),
    );
  } catch (error) {
    req.log.error({ err: error }, "Failed to list admin places");
    res.status(500).json({ error: "Place records could not be loaded." });
  }
});

router.patch("/admin/places/:id", async (req: Request, res: Response) => {
  const params = UpdateAdminPlaceParams.safeParse(req.params);
  const body = UpdateAdminPlaceBody.safeParse(req.body);
  if (!params.success || !body.success || !Object.keys(body.data).length) {
    res.status(400).json({ error: "Provide valid place details to update." });
    return;
  }

  try {
    const [updated] = await db
      .update(placesTable)
      .set(body.data)
      .where(eq(placesTable.id, params.data.id))
      .returning({ id: placesTable.id });
    if (!updated) {
      res.status(404).json({ error: "Place not found." });
      return;
    }
    const place = await getAdminPlace(updated.id);
    if (!place) {
      res.status(404).json({ error: "Place not found." });
      return;
    }
    res.json(UpdateAdminPlaceResponse.parse(place));
  } catch (error) {
    req.log.error({ err: error }, "Failed to update place");
    res.status(500).json({ error: "Place details could not be saved." });
  }
});

router.delete("/admin/places/:id", async (req: Request, res: Response) => {
  const params = RemoveAdminPlaceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid place." });
    return;
  }
  try {
    const [removed] = await db
      .update(placesTable)
      .set({ isActive: false })
      .where(eq(placesTable.id, params.data.id))
      .returning({ id: placesTable.id });
    if (!removed) {
      res.status(404).json({ error: "Place not found." });
      return;
    }
    res.status(204).end();
  } catch (error) {
    req.log.error({ err: error }, "Failed to remove place");
    res.status(500).json({ error: "Place could not be removed." });
  }
});

router.patch(
  "/admin/places/:id/verification",
  async (req: Request, res: Response) => {
    const params = VerifyAdminPlaceParams.safeParse(req.params);
    const body = VerifyAdminPlaceBody.safeParse(req.body);
    if (!params.success || !body.success) {
      res.status(400).json({ error: "Provide a valid verification state." });
      return;
    }
    if (!req.isAuthenticated() || !req.user) {
      res.status(401).json({ error: "Sign in to continue." });
      return;
    }
    try {
      const [updated] = await db
        .update(placesTable)
        .set({
          verifiedAt: body.data.verified ? new Date() : null,
          verifiedBy: body.data.verified ? req.user.id : null,
        })
        .where(eq(placesTable.id, params.data.id))
        .returning({ id: placesTable.id });
      if (!updated) {
        res.status(404).json({ error: "Place not found." });
        return;
      }
      const place = await getAdminPlace(updated.id);
      if (!place) {
        res.status(404).json({ error: "Place not found." });
        return;
      }
      res.json(VerifyAdminPlaceResponse.parse(place));
    } catch (error) {
      req.log.error({ err: error }, "Failed to update place verification");
      res.status(500).json({ error: "Verification state could not be saved." });
    }
  },
);

router.get("/admin/reviews", async (req: Request, res: Response) => {
  try {
    res.json(ListAdminReviewsResponse.parse(await getAdminReviews()));
  } catch (error) {
    req.log.error({ err: error }, "Failed to list admin reviews");
    res.status(500).json({ error: "Reviews could not be loaded." });
  }
});

router.patch("/admin/reviews/:id", async (req: Request, res: Response) => {
  const params = ModerateAdminReviewParams.safeParse(req.params);
  const body = ModerateAdminReviewBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Provide a valid moderation action." });
    return;
  }
  if (!req.isAuthenticated() || !req.user) {
    res.status(401).json({ error: "Sign in to continue." });
    return;
  }

  try {
    const { action } = body.data;
    const [updated] = await db
      .update(reviewsTable)
      .set({
        visibility:
          action === "hide" ? "hidden" : action === "remove" ? "removed" : undefined,
        checkedAt: new Date(),
        checkedBy: req.user.id,
      })
      .where(eq(reviewsTable.id, params.data.id))
      .returning({ id: reviewsTable.id });
    if (!updated) {
      res.status(404).json({ error: "Review not found." });
      return;
    }
    const review = (await getAdminReviews()).find(
      (item) => item.id === updated.id,
    );
    if (!review) {
      res.status(404).json({ error: "Review not found." });
      return;
    }
    res.json(ModerateAdminReviewResponse.parse(review));
  } catch (error) {
    req.log.error({ err: error }, "Failed to moderate review");
    res.status(500).json({ error: "Review moderation could not be completed. Refresh to check its current state." });
  }
});

router.delete(
  "/admin/review-photos/:id",
  async (req: Request, res: Response) => {
    const params = RemoveAdminReviewPhotoParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: "Invalid photo." });
      return;
    }
    const [photo] = await db
      .select()
      .from(reviewPhotosTable)
      .where(eq(reviewPhotosTable.id, params.data.id))
      .limit(1);
    if (!photo) {
      res.status(404).json({ error: "Photo not found." });
      return;
    }

    try {
      const file = await objectStorage.getObjectEntityFile(photo.objectPath);
      await file.delete({ ignoreNotFound: true });
    } catch (error) {
      if (!(error instanceof ObjectNotFoundError)) {
        req.log.error({ err: error }, "Failed to delete review photo object");
        res.status(500).json({ error: "Photo could not be removed." });
        return;
      }
    }
    await db
      .delete(reviewPhotosTable)
      .where(eq(reviewPhotosTable.id, params.data.id));
    res.status(204).end();
  },
);

export default router;
