"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addGalleryPhoto, removeGalleryPhoto } from "@/lib/admin/actions";
import { uploadImage } from "@/lib/upload";

export function GalleryUpload({ businessId, folder, photos }: { businessId: string; folder: string; photos: { path: string; url: string }[] }) {
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();

  const choose = (input: HTMLInputElement) => {
    const files = [...(input.files ?? [])];
    input.value = "";
    if (!files.length) return;
    start(async () => {
      try {
        for (const [i, file] of files.entries()) {
          setMessage(`Uploading ${i + 1} of ${files.length}…`);
          const result = await addGalleryPhoto(businessId, await uploadImage(folder, file));
          setMessage(result.message);
          if (!result.ok) break;
        }
      } catch (error) {
        setMessage(`Upload failed: ${(error as Error).message}`);
      }
      router.refresh();
    });
  };

  return (
    <div className="grid gap-3 md:col-span-2">
      <h2 className="block-title">Gallery</h2>
      <p className="text-sm text-silver">Up to 24 photos of your work, premises or products.</p>
      {photos.length > 0 && (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {photos.map((photo, i) => (
            <li key={photo.path} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.url} alt={`Gallery photo ${i + 1}`} className="aspect-square w-full rounded-lg border border-white/10 object-cover" />
              <button type="button" disabled={pending} aria-label={`Remove gallery photo ${i + 1}`}
                className="absolute top-1 right-1 grid size-8 place-items-center rounded-full bg-ink/90 ring-1 ring-white/30"
                onClick={() => start(async () => { setMessage((await removeGalleryPhoto(businessId, photo.path)).message); router.refresh(); })}>
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <input type="file" multiple accept="image/png,image/jpeg,image/webp" aria-label="Add gallery photos" className="input" disabled={pending || photos.length >= 24} onChange={(e) => choose(e.target)} />
      <span role="status" className="hint">{message}</span>
    </div>
  );
}
