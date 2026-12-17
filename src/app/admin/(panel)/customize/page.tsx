import Link from "next/link";
import { ThemeForm } from "@/components/admin/theme-form";
import { requireMember } from "@/lib/admin/auth";
import { parseTheme } from "@/lib/theme";

export default async function Customize() {
  const { supabase, accountId } = await requireMember();
  const [{ data: theme }, { data: profile }] = await Promise.all([
    supabase.from("site_themes").select("*").eq("account_id", accountId).maybeSingle(),
    supabase.from("profiles").select("full_name").eq("account_id", accountId).limit(1).maybeSingle(),
  ]);
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="page-title mr-auto">Customize</h1>
        <Link href="/admin/preview" className="btn w-full justify-center sm:w-auto">Preview saved look</Link>
      </div>
      <p className="-mt-3 text-sm text-silver">Choose how your public pages look. Your dashboard stays black and gold.</p>
      <ThemeForm saved={parseTheme(theme)} name={profile?.full_name ?? "Your name"} />
    </>
  );
}
