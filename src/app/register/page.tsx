import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { GoogleButton } from "@/components/admin/google-button";
import { RegisterForm } from "@/components/admin/register-form";
import { AuthScreen } from "@/components/landing/auth-screen";
import { HAS_SUPABASE } from "@/lib/env";
import { serverClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Register | VEYLOQ" };

export default async function RegisterPage() {
  if (HAS_SUPABASE && (await (await serverClient()).auth.getUser()).data.user) redirect("/admin");
  return (
    <AuthScreen words={["Start", "your", "page"]} note="Create a login and add your first company. Nothing is public until you publish it.">
      {!HAS_SUPABASE ? <p className="text-sm">No database is connected yet.</p> : <><GoogleButton /><RegisterForm /></>}
      <p className="mt-5 text-xs text-[#9a9ea8]">By registering you agree to the <Link href="/terms" className="underline">terms</Link> and <Link href="/privacy" className="underline">privacy notice</Link>.</p>
      <p className="mt-5 text-sm text-[#9a9ea8]">Already registered? <Link href="/admin/login" className="text-[#d4af37] underline">Sign in</Link></p>
    </AuthScreen>
  );
}
