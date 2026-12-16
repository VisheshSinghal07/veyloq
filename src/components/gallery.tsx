"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useRef, useState } from "react";

/** A grid of photos that open large over the page. */
export function Gallery({ photos, name }: { photos: string[]; name: string }) {
  const [index, setIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const step = (by: number) => setIndex((i) => (i + by + photos.length) % photos.length);
  const round = "grid size-12 place-items-center rounded-full bg-black/70 text-white ring-1 ring-white/30";

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {photos.map((url, i) => (
          <li key={url} data-reveal>
            <button type="button" className="tile" onClick={() => { setIndex(i); dialog.current?.showModal(); }} aria-label={`Open photo ${i + 1} of ${photos.length}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={`${name}, photo ${i + 1}`} loading="lazy" />
            </button>
          </li>
        ))}
      </ul>
      <dialog ref={dialog} className="m-auto max-h-dvh max-w-none bg-transparent p-4 backdrop:bg-black/90"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        onKeyDown={(e) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photos[index]} alt={`${name}, photo ${index + 1}`} className="max-h-[75dvh] max-w-[90vw] object-contain" />
        <div className="mt-4 flex justify-center gap-4">
          {photos.length > 1 && <button type="button" className={round} onClick={() => step(-1)} aria-label="Previous photo"><ChevronLeft size={20} /></button>}
          <button type="button" className={round} onClick={() => dialog.current?.close()} aria-label="Close"><X size={20} /></button>
          {photos.length > 1 && <button type="button" className={round} onClick={() => step(1)} aria-label="Next photo"><ChevronRight size={20} /></button>}
        </div>
      </dialog>
    </>
  );
}
