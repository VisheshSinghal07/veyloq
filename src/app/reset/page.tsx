import type { Metadata } from "next";
import Link from "next/link";
import { ResetForm } from "@/components/admin/password-forms";
import { AuthScreen } from "@/components/landing/auth-screen";

export const metadata: Metadata = { title: "New password", robots: { index: false, follow: false }, referrer: "no-referrer" };

// The token is only spent when the form is sent, so an email scanner opening the link does not use it up.
export default async function Reset({ searchParams }: { searchParams: Promise<{ token_hash?: string }> }) {
  const token = (await searchParams).token_hash ?? "";
  return (
    <AuthScreen words={["Choose", "a new", "password"]} note="Pick a password you do not use anywhere else.">
      <ResetForm token={token} />
      <p className="mt-5 text-sm text-[#9a9ea8]"><Link href="/forgot" className="text-[#d4af37] underline">Ask for a new link</Link></p>
    </AuthScreen>
  );
}
