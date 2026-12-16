"use client";

import { Bookmark } from "lucide-react";
import { PENDING_SAVE } from "@/lib/saved";

/** Takes the visitor to their Saved tab, by way of sign-in if needed. */
export function SaveProfile({ number }: { number: string }) {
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
