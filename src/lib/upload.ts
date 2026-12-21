// Files go straight from the browser to storage. The bucket enforces type, size and account folder.
import { browserClient } from "@/lib/supabase/browser";

const EXTENSIONS: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "application/pdf": "pdf" };

export async function upload(bucket: string, folder: string, file: File) {
  const path = `${folder}/${crypto.randomUUID()}.${EXTENSIONS[file.type]}`;
  const { error } = await browserClient().storage.from(bucket).upload(path, file, { contentType: file.type });
  // The folder is the person's own, so a refusal here means the account is out of room.
  if (error) throw new Error(/row-level security/i.test(error.message) ? "Your storage is full. Remove some files first." : error.message);
  return path;
}

// Phone photos are far bigger than a page needs, so large pictures are shrunk here, in the browser.
const LIMIT = 5 * 1024 * 1024; // the bucket's own limit
const LONGEST = 1600;

// The format is kept, so logos stay see-through and still show in link previews.
async function shrink(file: File) {
  const picture = await createImageBitmap(file).catch(() => null);
  if (!picture) throw new Error("This picture could not be read. Try another one.");
  const longest = Math.max(picture.width, picture.height);
  if (longest <= LONGEST && file.size <= 1024 * 1024) return file;

  const canvas = document.createElement("canvas");
  for (let side = Math.min(longest, LONGEST); side >= 400; side = Math.round(side * 0.75)) {
    canvas.width = Math.max(1, Math.round((picture.width * side) / longest));
    canvas.height = Math.max(1, Math.round((picture.height * side) / longest));
    const context = canvas.getContext("2d")!;
    context.imageSmoothingQuality = "high";
    context.drawImage(picture, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, file.type, 0.85));
    if (!blob) break;
    // A picture that was already small enough stays as it is if re-saving would only make it heavier.
    if (longest <= LONGEST && file.size <= LIMIT && blob.size >= file.size) return file;
    if (blob.size <= LIMIT) return new File([blob], file.name, { type: blob.type });
  }
  throw new Error("This picture is too large. Try a smaller one.");
}

export async function uploadImage(folder: string, file: File) {
  if (!file.type.startsWith("image/") || !EXTENSIONS[file.type]) throw new Error("Use a PNG, JPG or WebP image.");
  if (file.size > 40 * 1024 * 1024) throw new Error("Images must be under 40 MB.");
  return upload("brand-assets", folder, await shrink(file));
}
