export const PROFILE_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
export const MAX_SOURCE_IMAGE_MB = 10;
const MAX_SIDE = 512;

/**
 * Shrink a chosen picture to a small JPEG data URL. The API stores at most
 * 500 KB, and re-encoding also drops metadata such as the photo's location.
 */
export async function toProfileImage(file: File): Promise<string> {
  if (!PROFILE_IMAGE_TYPES.includes(file.type)) {
    throw new Error("Please select a PNG, JPEG or WebP image.");
  }
  if (file.size > MAX_SOURCE_IMAGE_MB * 1024 * 1024) {
    throw new Error(`Image must be smaller than ${MAX_SOURCE_IMAGE_MB} MB.`);
  }

  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("This image could not be read. Try another file.");
  });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot process images.");
  // JPEG has no transparency; without this, clear areas turn black.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.85);
}
