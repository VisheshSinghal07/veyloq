"use client";

import { ArrowRight } from "lucide-react";
import { useActionState } from "react";
import { PasswordInput } from "@/components/admin/password-input";
import { choosePassword, requestReset } from "@/lib/admin/password";

const start = { ok: false, message: "" };
const Note = ({ ok, message }: typeof start) => (
  <p role="alert" className={`min-h-5 text-sm ${ok ? "text-[#d4af37]" : "text-red-300"}`}>{message}</p>
);

export function ForgotForm() {
  const [state, action, pending] = useActionState(requestReset, start);
  return (
    <form action={action} className="lp-form">
      <label className="lp-field">Email<input name="email" type="email" autoComplete="username" required /></label>
      <Note {...state} />
      <button className="lp-btn lp-btn-gold" disabled={pending}>{pending ? "Sending…" : "Send reset link"} <ArrowRight className="size-4" /></button>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(choosePassword, start);
  return (
    <form action={action} className="lp-form">
      <input type="hidden" name="token" value={token} />
      <label className="lp-field">New password<PasswordInput name="password" autoComplete="new-password" minLength={10} required /><small>At least 10 characters.</small></label>
      <label className="lp-field">Repeat password<PasswordInput name="confirm" autoComplete="new-password" minLength={10} required /></label>
      <Note {...state} />
      <button className="lp-btn lp-btn-gold" disabled={pending}>{pending ? "Saving…" : "Save new password"} <ArrowRight className="size-4" /></button>
    </form>
  );
}
