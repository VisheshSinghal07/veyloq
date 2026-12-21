"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { PasswordInput } from "@/components/admin/password-input";
import { signIn } from "@/lib/admin/sign-in";

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, { ok: false, message: "" });
  return (
    <form action={action} className="lp-form">
      <label className="lp-field">Email<input name="email" type="email" autoComplete="username" required /></label>
      <label className="lp-field">Password<PasswordInput name="password" autoComplete="current-password" required /></label>
      <Link href="/forgot" className="justify-self-end text-xs text-[#d4af37] underline">Forgot password?</Link>
      <p role="alert" className="min-h-5 text-sm text-red-300">{state.message}</p>
      <button className="lp-btn lp-btn-gold" disabled={pending}>{pending ? "Signing in…" : "Sign in"} <ArrowRight className="size-4" /></button>
    </form>
  );
}
