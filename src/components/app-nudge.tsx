"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

/** When to show the note again after someone closes it. The app sets "has it" for good. */
const QUIET = "veyloq_app_note";
const MONTH = 30 * 24 * 60 * 60 * 1000;

/**
 * A small note that the page is nicer in the app. Only on Android, where there is an app to get,
 * and only after the visitor has had a moment with the page.
 */
export function AppNudge() {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!/Android/i.test(navigator.userAgent) || window.top !== window) return;
    try {
      // The app adds ?app=1 to pages it opens in the browser.
      if (new URLSearchParams(location.search).has("app")) localStorage.setItem(QUIET, "has");
      const kept = localStorage.getItem(QUIET);
      if (kept === "has" || Date.now() - Number(kept) < MONTH) return;
    } catch {}
    const timer = setTimeout(() => setShown(true), 2200);
    return () => clearTimeout(timer);
  }, []);

  if (!shown) return null;

  const close = () => {
    try {
      localStorage.setItem(QUIET, String(Date.now()));
    } catch {}
    setShown(false);
  };

  return (
    <aside className="app-note" aria-label="VEYLOQ app">
      <span className="app-note-mark" aria-hidden />
      <p>
        <strong>Even better in the app</strong>
        <span>Keep this card in one tap.</span>
      </p>
      <Link href="/#app" className="app-note-get">Get it</Link>
      <button type="button" onClick={close} aria-label="Close"><X size={15} /></button>
    </aside>
  );
}
