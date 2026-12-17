// Supabase pauses a free project that sits unused for about a week. Vercel calls this once a day
// (see vercel.json) so that the database always has a recent request.
import { NextResponse } from "next/server";
import { HAS_SUPABASE } from "@/lib/env";
import { publicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!HAS_SUPABASE) return NextResponse.json({ ok: false }, { status: 503 });
  // A real read that returns nothing: no page has this number.
  const { error } = await publicClient().rpc("public_profile", { target_handle: "0000000000" }, { get: true });
  if (error) console.error("Keep-alive could not reach the database:", error.message);
  return NextResponse.json({ ok: !error }, { status: error ? 503 : 200 });
}
