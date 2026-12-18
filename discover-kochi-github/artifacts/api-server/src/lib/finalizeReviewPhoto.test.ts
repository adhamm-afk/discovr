import assert from "node:assert/strict";
import { test } from "node:test";
import type { File } from "@google-cloud/storage";
import { finalizeReviewPhoto, InvalidReviewPhotoError } from "./finalizeReviewPhoto";
import { ObjectStorageService } from "./objectStorage";

test("finalization copies the validated generation into a create-only final object", async () => {
  const name = "private/uploads/11111111-1111-1111-1111-111111111111";
  const calls: Array<{ name: string; generation?: string | number }> = [];
  const destination = { name: "final" };
  const bucket = {
    file(fileName: string, options?: { generation?: string | number }) {
      calls.push({ name: fileName, generation: options?.generation });
      if (fileName === name) {
        assert.equal(options?.generation, "12345678901234567");
        return {
          async copy(target: unknown, config: unknown) {
            assert.equal(target, destination);
            assert.deepEqual(config, { preconditionOpts: { ifGenerationMatch: 0 } });
          },
        };
      }
      assert.match(fileName, /^private\/review-photos\/[a-f0-9-]{36}$/);
      return destination;
    },
  };
  const staging = {
    name,
    bucket,
    async getMetadata() {
      return [{ size: "70", contentType: "image/png", generation: "12345678901234567" }];
    },
  } as unknown as File;
  const finalized = await finalizeReviewPhoto(staging, { sizeBytes: 70, contentType: "image/png" });
  assert.match(finalized.objectPath, /^\/objects\/review-photos\/[a-f0-9-]{36}$/);
  assert.equal(calls.length, 2);
});

test("invalid or changed metadata cannot be finalized", async () => {
  for (const metadata of [
    { size: "5242881", contentType: "image/png", generation: "1" },
    { size: "70", contentType: "text/html", generation: "1" },
    { size: "71", contentType: "image/png", generation: "1" },
    { size: "70", contentType: "image/png" },
  ]) {
    const staging = {
      name: "private/uploads/11111111-1111-1111-1111-111111111111",
      async getMetadata() { return [metadata]; },
    } as unknown as File;
    await assert.rejects(
      finalizeReviewPhoto(staging, { sizeBytes: 70, contentType: "image/png" }),
      InvalidReviewPhotoError,
    );
  }
});

test("reusing a real PUT URL cannot change the published photo", {
  skip: process.env.RUN_STORAGE_INTEGRATION_TESTS !== "1",
}, async () => {
  const storage = new ObjectStorageService();
  const image = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII=",
    "base64",
  );
  // Keep the signed URL in memory only, never in logs or test output.
  const uploadURL = await storage.getObjectEntityUploadURL();
  const path = storage.normalizeObjectEntityPath(uploadURL);
  const upload = await fetch(uploadURL, {
    method: "PUT", headers: { "Content-Type": "image/png" }, body: image,
  });
  assert.equal(upload.status, 200, "Initial staging upload must succeed");
  const staging = await storage.getObjectEntityFile(path);
  let finalized: Awaited<ReturnType<typeof finalizeReviewPhoto>> | undefined;
  try {
    finalized = await finalizeReviewPhoto(staging, {
      sizeBytes: image.length, contentType: "image/png",
    });
    const servedFile = await storage.getObjectEntityFile(finalized.objectPath);
    const [before] = await servedFile.download();
    assert.deepEqual(before, image);

    // An attacker still possesses this capability after publishing the review.
    const replacement = Buffer.alloc(5 * 1024 * 1024 + 1, 65);
    const overwrite = await fetch(uploadURL, {
      method: "PUT", headers: { "Content-Type": "text/plain" }, body: replacement,
    });
    assert.equal(overwrite.status, 200, "The old URL can still write only its staging object");
    const [after] = await servedFile.download();
    const [metadata] = await servedFile.getMetadata();
    assert.deepEqual(after, image, "Published bytes must remain unchanged");
    assert.equal(metadata.contentType, "image/png");
    assert.equal(Number(metadata.size), image.length);
    await assert.rejects(
      finalizeReviewPhoto(staging, { sizeBytes: image.length, contentType: "image/png" }),
      InvalidReviewPhotoError,
    );
  } finally {
    await staging.delete({ ignoreNotFound: true });
    if (finalized) await finalized.file.delete({ ignoreNotFound: true });
  }
});
