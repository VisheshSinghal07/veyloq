import Link from "next/link";

export default function NotFound() {
  return (
    <main className="shell grid min-h-dvh place-content-center justify-items-center gap-5 text-center">
      <p className="eyebrow">404</p>
      <h1 className="text-4xl">This profile is not available</h1>
      <p className="max-w-sm text-silver">The link may be mistyped, or the profile is no longer published.</p>
      <Link href="/" className="btn btn-primary">Go to the home page</Link>
    </main>
  );
}
