// Files go straight from the browser to storage. The bucket enforces type, size and account folder.
import { browserClient } from "@/lib/supabase/browser";

const EXTENSIONS: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "application/pdf": "pdf" };

export async function upload(bucket: string, folder: string, file: File) {
  const path = `${folder}/${crypto.randomUUID()}.${EXTENSIONS[file.type]}`;
  const { error } = await browserClient().storage.from(bucket).upload(path, file, { contentType: file.type });
  if (error) throw new Error(error.message);
  return path;
}

export async function uploadImage(folder: string, file: File) {
  if (!file.type.startsWith("image/") || !EXTENSIONS[file.type]) throw new Error("Use a PNG, JPG or WebP image.");
  if (file.size > 5 * 1024 * 1024) throw new Error("Images must be under 5 MB.");
  return upload("brand-assets", folder, file);
}
