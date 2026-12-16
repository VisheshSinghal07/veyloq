import { notFound } from "next/navigation";
import { PreviewBar } from "@/components/admin/preview-bar";
import { MasterView } from "@/components/master-view";
import { requireMember } from "@/lib/admin/auth";
import { parseTheme } from "@/lib/theme";
import { BUSINESS_SELECT, toBusiness, toProfile, type BusinessRow, type ProfileRow } from "@/lib/mapping";

export default async function PreviewProfile() {
  const { supabase, accountId } = await requireMember();
  const [{ data: profile }, { data: companies }, { data: theme }] = await Promise.all([
    supabase.from("profiles").select("*").eq("account_id", accountId).limit(1).maybeSingle(),
    supabase.from("businesses").select(BUSINESS_SELECT).eq("account_id", accountId).neq("status", "archived").eq("show_on_master_profile", true).order("sort_order").order("created_at"),
    supabase.from("site_themes").select("*").eq("account_id", accountId).maybeSingle(),
  ]);
  if (!profile) notFound();
  return (
    <>
      <PreviewBar back="/admin/profile" note="Preview, including draft companies. Visitors see published ones only." />
      <MasterView
        profile={toProfile(profile as ProfileRow)}
        companies={(companies as BusinessRow[]).map((row) => toBusiness(row))}
        theme={parseTheme(theme)}
        companyHref={(slug) => `/admin/preview/${slug}`}
      />
    </>
  );
}
