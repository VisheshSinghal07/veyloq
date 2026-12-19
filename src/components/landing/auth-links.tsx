"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

// The sign-in cookie is readable by the page, so a signed-in visitor sees a way back in
// instead of Sign in and Register, which would only send them to the dashboard.
const signedIn = () => /(?:^|;\s*)sb-[^=]*-auth-token/.test(document.cookie);
const never = () => () => {};

export function AuthLinks() {
  const inside = useSyncExternalStore(never, signedIn, () => false);
  if (inside) return <Link href="/admin" prefetch={false} className="lp-btn lp-btn-gold">Dashboard</Link>;
  return (
    <>
      <Link href="/admin/login" prefetch={false}>Sign in</Link>
      <Link href="/register" prefetch={false} className="lp-btn lp-btn-gold">Register</Link>
    </>
  );
}
