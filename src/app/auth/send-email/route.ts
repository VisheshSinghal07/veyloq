// Supabase calls this instead of sending account emails itself (its "Send Email" hook).
// Only requests signed with the hook secret are accepted.
import { NextResponse, type NextRequest } from "next/server";
import { Webhook } from "standardwebhooks";
import { SUPABASE_URL } from "@/lib/env";
import { sendMail, type Mail } from "@/lib/mail";
import { SITE_URL } from "@/lib/site";

interface Payload {
  user: { email: string; new_email?: string };
  email_data: { token: string; token_hash: string; token_hash_new?: string; redirect_to: string; email_action_type: string };
}

const LINKS: Record<string, { subject: string; body: string; label: string }> = {
  signup: { subject: "Confirm your VEYLOQ account", body: "Press the button to confirm your email address and finish registering.", label: "Confirm email" },
  recovery: { subject: "Reset your VEYLOQ password", body: "Press the button to choose a new password.", label: "Reset password" },
  magiclink: { subject: "Your VEYLOQ sign-in link", body: "Press the button to sign in.", label: "Sign in" },
  invite: { subject: "You are invited to VEYLOQ", body: "Press the button to accept the invitation.", label: "Accept invitation" },
  email_change: { subject: "Confirm your new email address", body: "Press the button to confirm the change of email address.", label: "Confirm change" },
};

function messages({ user, email_data }: Payload): Mail[] {
  const { token, token_hash, token_hash_new, redirect_to, email_action_type: type } = email_data;
  if (type === "reauthentication") {
    return [{ to: user.email, subject: "Your VEYLOQ security code", heading: "Your security code", body: "Type this code to continue.", code: token }];
  }
  const text = LINKS[type];
  if (!text) return [];
  const to = (address: string, hash: string): Mail => {
    // A reset opens our own page, which works on any device. Other links go through Supabase.
    const url = type === "recovery" ? new URL("/reset", SITE_URL) : new URL("/auth/v1/verify", SUPABASE_URL);
    url.search = new URLSearchParams(type === "recovery" ? { token_hash: hash } : { token: hash, type, redirect_to }).toString();
    return { to: address, subject: text.subject, heading: text.subject, body: text.body, link: { label: text.label, url: url.toString() } };
  };
  if (type !== "email_change") return [to(user.email, token_hash)];
  // Supabase names these crosswise: token_hash belongs to the new address, token_hash_new to the current one.
  const list = [to(user.new_email || user.email, token_hash)];
  if (token_hash_new) list.push(to(user.email, token_hash_new));
  return list;
}

const fail = (status: number, message: string) => NextResponse.json({ error: { http_code: status, message } }, { status });

export async function POST(request: NextRequest) {
  const secret = process.env.SEND_EMAIL_HOOK_SECRET;
  if (!secret) return fail(500, "Email sending is not set up.");

  let payload: Payload;
  try {
    const key = secret.replace("v1,whsec_", "");
    payload = new Webhook(key).verify(await request.text(), Object.fromEntries(request.headers)) as Payload;
  } catch {
    return fail(401, "The request signature is not valid.");
  }

  try {
    await sendMail(messages(payload));
  } catch (error) {
    // The reason goes to the server log only; it can name the mail account.
    console.error("Could not send account email:", error instanceof Error ? error.message : error);
    return fail(500, "The email could not be sent.");
  }
  return NextResponse.json({});
}
