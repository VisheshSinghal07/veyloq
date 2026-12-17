"use client";

import { useEffect } from "react";

type AppWindow = Window & { ReactNativeWebView?: { postMessage: (message: string) => void } };
export type AppPage = { name: string; path: string; live: boolean };

/** Inside the phone app, tells it which pages can be written to an NFC card. */
export function AppPages({ pages }: { pages: AppPage[] }) {
  useEffect(() => {
    (window as AppWindow).ReactNativeWebView?.postMessage(JSON.stringify({ type: "pages", pages }));
  }, [pages]);
  return null;
}
