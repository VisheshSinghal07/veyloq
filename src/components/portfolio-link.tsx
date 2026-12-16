"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";

const KEY = "from-portfolio";
const subscribe = () => () => {};
const read = () => {
  try {
    const path = sessionStorage.getItem(KEY);
    return path?.startsWith("/u/") ? path : "";
  } catch {
    return "";
  }
};

/** Rendered on the master page. */
export function RememberPortfolio({ path }: { path: string }) {
  useEffect(() => {
    try {
      sessionStorage.setItem(KEY, path);
    } catch {}
  }, [path]);
  return null;
}

/** Shown on a company page only when the visitor arrived through the master page. */
export function BackToPortfolio() {
  const path = useSyncExternalStore(subscribe, read, () => "");
  if (!path) return <span />;
  return (
    <Link href={`${path}#companies`} className="flex items-center gap-2 text-xs font-semibold text-silver hover:text-pearl">
      <ArrowLeft size={16} /> All businesses
    </Link>
  );
}
