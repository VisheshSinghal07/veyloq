// Sign-in, registration and password reset run in the visitor's browser. Supabase limits attempts by
// internet address, so from our server everyone would share one limit and one person could use it up.
import { browserClient } from "../supabase/browser";
import { HAS_SUPABASE } from "../env";
import * as schema from "./schema";
import type { FormState } from "./schema";

const fail = (message: string): FormState => ({ ok: false, message });
// A full load, so that the server sees the new sign-in cookie.
const open = (path: string) => {
  window.location.assign(path);
  return { ok: false, message: "" };
};
const returnAddress = () => `${window.location.origin}/auth/confirm`;

export async function signIn(_state: FormState, form: FormData): Promise<FormState> {
  if (!HAS_SUPABASE) return fail("No database is connected yet.");
  const { error } = await browserClient().auth.signInWithPassword({
    email: String(form.get("email") ?? "").trim(),
    password: String(form.get("password") ?? ""),
  });
  if (error?.status === 429) return fail("Too many attempts. Wait a while and try again.");
  // One message for every other failure, so the form does not reveal which emails exist.
  if (error) return fail("The email or password is not correct.");
  return open("/admin");
}

export async function register(_state: FormState, form: FormData): Promise<FormState> {
  if (!HAS_SUPABASE) return fail("No database is connected yet.");
  const input = schema.credentials.safeParse({ email: String(form.get("email") ?? "").trim(), password: String(form.get("password") ?? "") });
  if (!input.success) return fail(schema.problems(input.error));
  if (form.get("confirm") !== input.data.password) return fail("The two passwords do not match.");

  const { data, error } = await browserClient().auth.signUp({ ...input.data, options: { emailRedirectTo: returnAddress() } });
  if (error) {
    if (error.status === 429 || error.code === "over_email_send_rate_limit") return fail("Too many attempts. Wait a while and try again.");
    if (error.code === "weak_password") return fail("Choose a stronger password.");
    if (error.code === "user_already_exists" || error.code === "email_exists") return fail("This email already has an account. Sign in instead.");
    if (error.code === "email_address_invalid" || error.code === "validation_failed") return fail("That email address does not look right. Check it and try again.");
    return fail("We could not finish registering just now. Nothing was created, so please try again in a few minutes.");
  }
  if (data.session) return open("/admin/welcome");
  return { ok: true, message: "Check your email for a confirmation link, then sign in." };
}

export async function requestReset(_state: FormState, form: FormData): Promise<FormState> {
  if (!HAS_SUPABASE) return fail("No database is connected yet.");
  const email = String(form.get("email") ?? "").trim();
  if (!email) return fail("Enter your email address.");
  const { error } = await browserClient().auth.resetPasswordForEmail(email);
  if (error?.status === 429) return fail("Too many attempts. Wait a while and try again.");
  // The same answer whether or not the address has an account.
  return { ok: true, message: "If that address has an account, a reset link is on its way. Check spam too." };
}

export async function choosePassword(_state: FormState, form: FormData): Promise<FormState> {
  const password = String(form.get("password") ?? "");
  if (password.length < 10 || password.length > 72) return fail("Use 10 to 72 characters.");
  if (form.get("confirm") !== password) return fail("The two passwords do not match.");

  const supabase = browserClient();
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
  return open("/admin");
}
