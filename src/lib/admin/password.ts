"use server";

import { redirect } from "next/navigation";
import { HAS_SUPABASE } from "../env";
import { serverClient } from "../supabase/server";
import type { FormState } from "./schema";

const fail = (message: string): FormState => ({ ok: false, message });

export async function requestReset(_state: FormState, form: FormData): Promise<FormState> {
  if (!HAS_SUPABASE) return fail("No database is connected yet.");
  const email = String(form.get("email") ?? "").trim();
  if (!email) return fail("Enter your email address.");
  const { error } = await (await serverClient()).auth.resetPasswordForEmail(email);
  if (error?.status === 429) return fail("Too many attempts. Wait a while and try again.");
  if (error) console.error("Could not send a reset email:", error.message);
  // The same answer whether or not the address has an account.
  return { ok: true, message: "If that address has an account, a reset link is on its way. Check spam too." };
}

export async function choosePassword(_state: FormState, form: FormData): Promise<FormState> {
  const password = String(form.get("password") ?? "");
  if (password.length < 10 || password.length > 72) return fail("Use 10 to 72 characters.");
  if (form.get("confirm") !== password) return fail("The two passwords do not match.");

  const supabase = await serverClient();
  const token = String(form.get("token") ?? "");
  // The link works once. If the password is then refused, the person is already signed in and can try again.
  if (token) {
    const { error } = await supabase.auth.verifyOtp({ type: "recovery", token_hash: token });
    if (error && !(await supabase.auth.getUser()).data.user) return fail("That link has expired or was already used. Ask for a new one.");
  }
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === "same_password") return fail("Choose a password you have not used here before.");
    if (error.code === "weak_password") return fail("Choose a stronger password.");
    return fail("That link has expired or was already used. Ask for a new one.");
  }
  redirect("/admin");
}
