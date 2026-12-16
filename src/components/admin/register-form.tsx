"use client";

import { ArrowRight } from "lucide-react";
import { useActionState } from "react";
import { PasswordInput } from "@/components/admin/password-input";
import { register } from "@/lib/admin/actions";

export function RegisterForm() {
  const [state, action, pending] = useActionState(register, { ok: false, message: "" });
  if (state.ok) return <p role="status" className="leading-relaxed">{state.message}</p>;
  return (
    <form action={action} className="lp-form">
      <label className="lp-field">Email<input name="email" type="email" autoComplete="email" required /></label>
      <label className="lp-field">Password<PasswordInput name="password" autoComplete="new-password" minLength={10} maxLength={72} required /><small>At least 10 characters.</small></label>
      <label className="lp-field">Repeat password<PasswordInput name="confirm" autoComplete="new-password" minLength={10} maxLength={72} required /></label>
      <p role="alert" className="min-h-5 text-sm text-red-300">{state.message}</p>
      <button className="lp-btn lp-btn-gold" disabled={pending}>{pending ? "Creating…" : "Register"} <ArrowRight className="size-4" /></button>
    </form>
  );
}
