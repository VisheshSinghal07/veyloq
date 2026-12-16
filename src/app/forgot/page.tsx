import type { Metadata } from "next";
import Link from "next/link";
import { ForgotForm } from "@/components/admin/password-forms";
import { AuthScreen } from "@/components/landing/auth-screen";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false, follow: false } };

export default function Forgot() {
  return (
    <AuthScreen words={["Forgot", "your", "password"]} note="Enter your email and we will send a link to choose a new one.">
      <ForgotForm />
      <p className="mt-5 text-sm text-[#9a9ea8]"><Link href="/admin/login" className="text-[#d4af37] underline">Back to sign in</Link></p>
    </AuthScreen>
  );
}
