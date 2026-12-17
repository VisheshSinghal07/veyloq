import { ExternalLink, LogOut } from "lucide-react";
import { cookies } from "next/headers";
import Link from "next/link";
import { AppPages } from "@/components/admin/app-pages";
import { AdminNav, PendingSave } from "@/components/admin/nav";
import { Tour } from "@/components/admin/tour";
import { ThemeStyle } from "@/components/theme-style";
import { signOut } from "@/lib/admin/actions";
import { requireMember } from "@/lib/admin/auth";
import { PENDING_SAVE } from "@/lib/saved";
import { DEFAULT_THEME } from "@/lib/theme";
import "../admin.css";

const Logo = () => (
  <Link href="/admin" className="admin-logo"><i aria-hidden /><span>VEYLOQ</span><b>.</b></Link>
);

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user, accountId } = await requireMember();
  const [{ data: profile }, { data: companies }] = await Promise.all([
    supabase.from("profiles").select("handle, status").eq("account_id", accountId).limit(1).maybeSingle(),
    supabase.from("businesses").select("company_name, slug, status").eq("account_id", accountId).neq("status", "archived").order("sort_order"),
  ]);
  const pages = [
    ...(profile ? [{ name: "My business profile", path: `/u/${profile.handle}`, live: profile.status === "published" }] : []),
    ...(companies ?? []).map((c) => ({ name: c.company_name, path: `/${c.slug}`, live: c.status === "published" })),
  ];
  const waiting = (await cookies()).has(PENDING_SAVE);
  const site = profile?.status === "published" ? `/u/${profile.handle}` : null;
  const actions = (
    <>
      {site && (<a href={site} target="_blank" className="btn !min-h-10"><ExternalLink size={14} aria-hidden /> View site</a>)}
      <form action={signOut} className="grid"><button className="btn !min-h-10"><LogOut size={14} aria-hidden /> Sign out</button></form>
    </>
  );

  return (
    <div className="admin">
      <ThemeStyle theme={DEFAULT_THEME} />
      <AppPages pages={pages} />
      <aside className="admin-side">
        <Logo />
        <AdminNav />
        <div className="mt-auto grid gap-2">{actions}</div>
      </aside>
      <header className="admin-top">
        <Logo />
        <div className="flex gap-2">{actions}</div>
      </header>
      <main className="admin-main">
        {waiting && <PendingSave />}
        {children}
      </main>
      <AdminNav compact />
      <Tour offer={user.user_metadata.tour_done !== true} />
    </div>
  );
}
