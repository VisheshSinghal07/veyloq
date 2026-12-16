/** Shown at once while a dashboard or sign-in page is on its way, so the screen is never blank. */
export default function Loading() {
  return (
    <div role="status" className="grid min-h-dvh place-content-center justify-items-center gap-5">
      <span className="size-9 rotate-45 animate-pulse border-2 border-gold" aria-hidden />
      <span className="text-xs font-bold tracking-[0.3em] text-silver uppercase">Loading</span>
    </div>
  );
}
