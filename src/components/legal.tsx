import Link from "next/link";

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="shell max-w-2xl py-14">
      <Link href="/" className="eyebrow">◆ VEYLOQ</Link>
      <h1 className="mt-6 text-4xl">{title}</h1>
      <p className="mt-2 text-xs text-silver">Last updated 13 December 2026</p>
      <div className="mt-8 grid gap-4 text-sm leading-relaxed text-silver [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:text-pearl [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-1 [&_ul]:pl-5">
        {children}
      </div>
      <div className="mt-12"><LegalLinks /></div>
    </main>
  );
}

export function LegalLinks() {
  return (
    <p className="flex justify-center gap-5 text-xs text-silver/70">
      <Link href="/privacy">Privacy</Link>
      <Link href="/terms">Terms</Link>
    </p>
  );
}
