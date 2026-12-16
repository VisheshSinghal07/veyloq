import { notFound } from "next/navigation";
import { PreviewBar } from "@/components/admin/preview-bar";
import { CompanyView } from "@/components/company-view";
import { requireMember } from "@/lib/admin/auth";
import { parseTheme } from "@/lib/theme";
import { BUSINESS_SELECT, toBusiness, type BusinessRow } from "@/lib/mapping";

export default async function PreviewCompany({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { supabase, accountId } = await requireMember();
  const { data } = await supabase.from("businesses").select(BUSINESS_SELECT).eq("slug", slug).eq("account_id", accountId).maybeSingle();
  if (!data) notFound();
  const row = data as BusinessRow;
  const [{ data: theme }, { data: owner }] = await Promise.all([
    supabase.from("site_themes").select("*").eq("account_id", accountId).maybeSingle(),
    supabase.from("profiles").select("full_name").eq("account_id", accountId).limit(1).maybeSingle(),
  ]);
  return (
    <>
      <PreviewBar back={`/admin/companies/${row.id}`} note={row.status === "published" ? "Preview of a live page." : "Draft preview. Visitors cannot see this yet, and share links will not work until you publish."} />
      <CompanyView business={toBusiness({ ...row, owner_name: owner?.full_name })} theme={parseTheme(theme)} />
    </>
  );
}
