"use client";

import { useEffect } from "react";
import { isDemo } from "@/lib/demo";
import { HAS_SUPABASE, SUPABASE_KEY, SUPABASE_URL } from "@/lib/env";

function kindOf(element: HTMLElement) {
  if (element.dataset.tap) return element.dataset.tap;
  const href = element.getAttribute("href") ?? "";
  if (href.startsWith("tel:")) return "call";
  if (/^https:\/\/wa\.me\/\d/.test(href)) return "whatsapp";
  if (/^mailto:[^?]/.test(href)) return "email";
  if (href.endsWith(".vcf")) return "vcard";
  if (href.startsWith("/files/")) return "download";
}

/** Counts each kind of button once per page per browser tab, without identifying anyone. */
export function TrackTaps({ number }: { number: string }) {
  useEffect(() => {
    if (!HAS_SUPABASE || isDemo(number)) return;
    const count = (event: MouseEvent) => {
      const element = (event.target as Element).closest<HTMLElement>("a, [data-tap]");
      const kind = element && kindOf(element);
      if (!kind) return;
      try {
        const key = `tapped:${number}:${kind}`;
        if (sessionStorage.getItem(key)) return;
        sessionStorage.setItem(key, "1");
      } catch {}
      fetch(`${SUPABASE_URL}/rest/v1/rpc/record_tap`, {
        method: "POST",
        headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ target_number: number, kind }),
        keepalive: true,
      }).catch(() => {});
    };
    document.addEventListener("click", count, true);
    return () => document.removeEventListener("click", count, true);
  }, [number]);
  return null;
}
