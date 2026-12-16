"use client";

import { ArrowRight } from "lucide-react";
import { useActionState } from "react";
import { createAccount } from "@/lib/admin/actions";

export function WelcomeForm({ name }: { name?: string }) {
  const [state, action, pending] = useActionState(createAccount, { ok: false, message: "" });
  return (
    <form action={action} className="lp-form">
      <label className="lp-field">Your name<input name="full_name" autoComplete="name" defaultValue={name} maxLength={80} required /></label>
      <p role="alert" className="min-h-5 text-sm text-red-300">{state.message}</p>
      <button className="lp-btn lp-btn-gold" disabled={pending}>{pending ? "Setting up…" : "Open my dashboard"} <ArrowRight className="size-4" /></button>
    </form>
  );
}
