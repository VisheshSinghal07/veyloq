import Link from "next/link";

export function PreviewBar({ back, note }: { back: string; note: string }) {
  return (
    <div className="sticky top-0 z-40 flex flex-wrap items-center justify-center gap-3 border-b border-gold/30 bg-ink/95 px-4 py-2 text-xs">
      <span>{note}</span>
      <Link href={back} className="font-semibold text-champagne underline underline-offset-4">Back to editing</Link>
    </div>
  );
}
