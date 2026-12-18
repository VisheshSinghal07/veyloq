// A second visit to the database, at a time that changes from day to day. The free Vercel plan runs a
// job at most once a day at a fixed hour, so vercel.json has six of them, four hours apart, and the
// date picks which one does the work.
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { GET as visit } from "../route";

export const dynamic = "force-dynamic";

export async function GET() {
  const now = new Date();
  const chosen = createHash("sha256").update(now.toISOString().slice(0, 10)).digest()[0] % 6;
  if (Math.floor(now.getUTCHours() / 4) !== chosen) return NextResponse.json({ ok: true, skipped: true });
  return visit();
}
