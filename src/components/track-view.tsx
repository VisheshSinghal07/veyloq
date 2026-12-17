"use client";

import { useEffect } from "react";
import { isDemo } from "@/lib/demo";
import { HAS_SUPABASE, SUPABASE_KEY, SUPABASE_URL } from "@/lib/env";

/** Counts one visit per page per browser tab. No cookies and no visitor identity. */
export function TrackView({ slug, handle, member }: { slug?: string; handle?: string; member?: string }) {
  useEffect(() => {
    if (!HAS_SUPABASE || isDemo(slug ?? handle ?? member ?? "")) return;
    const key = `viewed:${slug ?? handle ?? member}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {}
    const [fn, body] = member
      ? ["record_tap", { target_number: member, kind: "view" }]
      : slug
        ? ["record_event", { target_slug: slug, kind: "view" }]
        : ["record_profile_view", { target_handle: handle }];
    fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      keepalive: true,
    }).catch(() => {});
  }, [slug, handle, member]);
  return null;
}
