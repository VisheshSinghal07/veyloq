"use client";

import { useEffect } from "react";

export default function ErrorScreen({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main className="shell grid min-h-dvh place-content-center justify-items-center gap-5 text-center">
      <p className="eyebrow">VEYLOQ</p>
      <h1 className="text-4xl">Something went wrong</h1>
      <p className="max-w-sm text-silver">This page could not be shown just now. Check your connection and try again.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" className="btn btn-primary" onClick={() => retry()}>Try again</button>
        {/* A full page load, so nothing from the failed view is carried over. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a className="btn" href="/">Go to the home page</a>
      </div>
    </main>
  );
}
