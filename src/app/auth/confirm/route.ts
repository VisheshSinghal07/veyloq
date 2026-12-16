// Where the confirmation email and Google sign-in lead after Supabase has checked them.
import { NextResponse, type NextRequest } from "next/server";
import { HAS_SUPABASE } from "@/lib/env";
import { serverClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const to = (path: string) => NextResponse.redirect(new URL(path, request.url));
  const code = request.nextUrl.searchParams.get("code");
  // Cancelling on Google's screen comes back with an error instead of a code.
  if (request.nextUrl.searchParams.has("error")) return to("/admin/login?notice=google");
  if (!HAS_SUPABASE || !code) return to("/admin/login?notice=link");
  const { error } = await (await serverClient()).auth.exchangeCodeForSession(code);
  // Opening the email on another device confirms the address but cannot sign in there.
  return to(error ? "/admin/login?notice=confirmed" : "/admin");
}
