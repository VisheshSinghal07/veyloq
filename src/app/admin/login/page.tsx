import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { GoogleButton } from "@/components/admin/google-button";
import { LoginForm } from "@/components/admin/login-form";
import { AuthScreen } from "@/components/landing/auth-screen";
import { HAS_SUPABASE } from "@/lib/env";
import { PENDING_SAVE } from "@/lib/saved";
import { serverClient } from "@/lib/supabase/server";

const notices: Record<string, string> = {
  confirmed: "Your email is confirmed. Sign in to continue.",
  open: "Try signing in. If that does not work, your email link may have expired.",
  link: "That link has expired or was already used. Try signing in.",
  google: "Google sign-in did not finish. Try again, or use your email.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  if (HAS_SUPABASE && (await (await serverClient()).auth.getClaims()).data?.claims) redirect("/admin");
  const notice = notices[(await searchParams).notice ?? ""]
    ?? ((await cookies()).has(PENDING_SAVE) ? "Sign in or register to save that profile." : undefined);
  return (
    <AuthScreen words={["Welcome", "back", "Sign in"]} note="Manage your profile, companies, documents and sharing links.">
      {!HAS_SUPABASE ? (
        <p className="text-sm">No database is connected. Follow the setup steps in README.md to use the dashboard.</p>
      ) : (
        <>
          {notice && <p role="status" className="mb-5 text-sm text-[#d4af37]">{notice}</p>}
          <GoogleButton />
          <LoginForm />
          <p className="mt-5 text-sm text-[#9a9ea8]">New here? <Link href="/register" className="text-[#d4af37] underline">Register</Link></p>
        </>
      )}
    </AuthScreen>
  );
}
