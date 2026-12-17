"use client";

import { Bookmark } from "lucide-react";
import { isDemo } from "@/lib/demo";
import { PENDING_SAVE } from "@/lib/saved";

/** Takes the visitor to their Saved tab, by way of sign-in if needed. */
export function SaveProfile({ number }: { number: string }) {
  // There is nothing to save on the demo pages.
  if (isDemo(number)) return null;
  return (
    <a
      className="btn"
      href={`/admin/saved?add=${number}`}
      onClick={() => {
        document.cookie = `${PENDING_SAVE}=${number}; max-age=86400; path=/; samesite=lax`;
      }}
    >
      <Bookmark size={16} /> Save profile
    </a>
  );
}
