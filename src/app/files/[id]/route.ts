// Permanent address for a document. Issues a short-lived signed link on each request,
// so the storage bucket stays private and drafts stay hidden from visitors.
import { NextResponse, type NextRequest } from "next/server";
import { HAS_SUPABASE } from "@/lib/env";
import { serverClient } from "@/lib/supabase/server";

const notFound = () => new Response("Not found", { status: 404 });

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!HAS_SUPABASE || !/^[0-9a-f-]{36}$/i.test(id)) return notFound();

  const supabase = await serverClient();
  // A signed-in owner reads their own row, drafts included. Everyone else needs the exact id of a published file.
  const own = await supabase.from("business_documents").select("file_path, document_name").eq("id", id).maybeSingle();
  const doc = own.data ?? (await supabase.rpc("public_document", { target: id }).maybeSingle<{ file_path: string; document_name: string }>()).data;
  if (!doc) return notFound();

  const download = request.nextUrl.searchParams.has("download") ? `${doc.document_name}.pdf` : false;
  const { data } = await supabase.storage.from("documents").createSignedUrl(doc.file_path, 60, { download });
  if (!data) return notFound();

  return NextResponse.redirect(data.signedUrl, { headers: { "Cache-Control": "no-store" } });
}
