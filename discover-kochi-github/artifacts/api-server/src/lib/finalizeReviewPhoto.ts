import { randomUUID } from "node:crypto";
import type { File } from "@google-cloud/storage";

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export class InvalidReviewPhotoError extends Error {}

/**
 * Publish a snapshot, never the client-writable staging object. The metadata and
 * copy use the same GCS generation; a concurrent replacement either copies the
 * validated generation or fails closed if that generation no longer exists.
 */
export async function finalizeReviewPhoto(
  stagingFile: File,
  expected: { sizeBytes: number; contentType: string },
): Promise<{ file: File; objectPath: string }> {
  const [metadata] = await stagingFile.getMetadata();
  const size = Number(metadata.size);
  const contentType = String(metadata.contentType ?? "");
  const generation = metadata.generation;
  if (
    !generation ||
    !Number.isSafeInteger(size) ||
    size <= 0 ||
    size > MAX_PHOTO_BYTES ||
    size !== expected.sizeBytes ||
    !ALLOWED_TYPES.has(contentType) ||
    contentType !== expected.contentType ||
    !/\/uploads\/[a-f0-9-]{36}$/i.test(stagingFile.name)
  ) {
    throw new InvalidReviewPhotoError("A photo does not match its upload details.");
  }

  const id = randomUUID();
  const finalName = stagingFile.name.replace(
    /\/uploads\/[a-f0-9-]{36}$/i,
    `/review-photos/${id}`,
  );
  const finalFile = stagingFile.bucket.file(finalName);
  const snapshot = stagingFile.bucket.file(stagingFile.name, { generation });
  await snapshot.copy(finalFile, {
    preconditionOpts: { ifGenerationMatch: 0 },
  });
  return { file: finalFile, objectPath: `/objects/review-photos/${id}` };
}
