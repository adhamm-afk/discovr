import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./auth";

export type PlaceTip = { title: string; text: string };

export const placesTable = pgTable(
  "places",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    area: text("area").notNull(),
    headline: text("headline").notNull(),
    categories: text("categories").array().notNull(),
    budget: text("budget").notNull(),
    description: text("description").notNull(),
    hours: text("hours").notNull(),
    bestTime: text("best_time").notNull(),
    entryFee: text("entry_fee").notNull(),
    gettingThere: text("getting_there").notNull(),
    thingsToDo: jsonb("things_to_do")
      .$type<PlaceTip[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    latitude: doublePrecision("latitude").notNull(),
    longitude: doublePrecision("longitude").notNull(),
    image: text("image").notNull(),
    imagePosition: text("image_position"),
    isSample: boolean("is_sample").notNull().default(true),
    isActive: boolean("is_active").notNull().default(true),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    verifiedBy: varchar("verified_by").references(() => usersTable.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("places_active_idx").on(table.isActive)],
);

export const reviewsTable = pgTable(
  "place_reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    placeId: text("place_id")
      .notNull()
      .references(() => placesTable.id, { onDelete: "cascade" }),
    userId: varchar("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    rating: integer("rating").notNull(),
    body: text("body").notNull(),
    visibility: text("visibility").notNull().default("published"),
    checkedAt: timestamp("checked_at", { withTimezone: true }),
    checkedBy: varchar("checked_by").references(() => usersTable.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("place_reviews_one_per_user_idx").on(
      table.placeId,
      table.userId,
    ),
    index("place_reviews_place_visibility_idx").on(
      table.placeId,
      table.visibility,
    ),
    check("place_reviews_rating_range", sql`${table.rating} between 1 and 5`),
    check(
      "place_reviews_visibility_values",
      sql`${table.visibility} in ('published', 'hidden', 'removed')`,
    ),
  ],
);

export const reviewPhotosTable = pgTable(
  "review_photos",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reviewId: uuid("review_id")
      .notNull()
      .references(() => reviewsTable.id, { onDelete: "cascade" }),
    userId: varchar("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    objectPath: text("object_path").notNull().unique(),
    contentType: varchar("content_type", { length: 100 }).notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    displayOrder: integer("display_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("review_photos_review_idx").on(table.reviewId),
    check("review_photos_size_positive", sql`${table.sizeBytes} > 0`),
    check(
      "review_photos_content_type",
      sql`${table.contentType} in ('image/jpeg', 'image/png', 'image/webp')`,
    ),
  ],
);

export const uploadIntentsTable = pgTable(
  "upload_intents",
  {
    objectPath: text("object_path").primaryKey(),
    userId: varchar("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    contentType: varchar("content_type", { length: 100 }).notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    attachedAt: timestamp("attached_at", { withTimezone: true }),
  },
  (table) => [
    index("upload_intents_user_expiry_idx").on(table.userId, table.expiresAt),
    check("upload_intents_size_positive", sql`${table.sizeBytes} > 0`),
    check(
      "upload_intents_content_type",
      sql`${table.contentType} in ('image/jpeg', 'image/png', 'image/webp')`,
    ),
  ],
);

export const insertPlaceSchema = createInsertSchema(placesTable).omit({
  createdAt: true,
  updatedAt: true,
  verifiedAt: true,
  verifiedBy: true,
});
export const insertReviewSchema = createInsertSchema(reviewsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  checkedAt: true,
  checkedBy: true,
  visibility: true,
});
export const insertReviewPhotoSchema = createInsertSchema(reviewPhotosTable).omit({
  id: true,
  createdAt: true,
});
export const insertUploadIntentSchema = createInsertSchema(uploadIntentsTable).omit({
  createdAt: true,
  attachedAt: true,
});

export const reviewRatingSchema = z.number().int().min(1).max(5);
export type Place = typeof placesTable.$inferSelect;
export type Review = typeof reviewsTable.$inferSelect;
export type ReviewPhoto = typeof reviewPhotosTable.$inferSelect;
export type UploadIntent = typeof uploadIntentsTable.$inferSelect;
