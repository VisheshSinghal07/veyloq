import Link from "next/link";
import { Mark } from "@/components/mark";
import { ShareButton } from "@/components/share";
import { requireMember } from "@/lib/admin/auth";
import { assetUrl, initials } from "@/lib/mapping";

export default async function Sharing() {
  const { supabase, accountId } = await requireMember();
  const [{ data: profile }, { data: companies }] = await Promise.all([
    supabase.from("profiles").select("full_name, designation, handle, status, photo_path").eq("account_id", accountId).limit(1).maybeSingle(),
    supabase.from("businesses").select("id, company_name, tagline, slug, status, logo_path").eq("account_id", accountId).neq("status", "archived").order("sort_order"),
  ]);
  const items = [
    ...(profile ? [{ id: "profile", name: "My business profile", title: profile.full_name, note: profile.designation, image: profile.photo_path, photo: true, edit: "/admin/profile", path: `/u/${profile.handle}`, preview: "/admin/preview", live: profile.status === "published" }] : []),
    ...(companies ?? []).map((c) => ({ id: c.id, name: c.company_name, title: c.company_name, note: c.tagline, image: c.logo_path, photo: false, edit: `/admin/companies/${c.id}`, path: `/${c.slug}`, preview: `/admin/preview/${c.slug}`, live: c.status === "published" })),
  ];

  return (
    <>
      <h1 className="page-title">Sharing</h1>
      <p className="text-sm text-silver">Open Share for the link, WhatsApp, email and a downloadable QR code.</p>
      <ul className="panel divide-y divide-white/8">
        {items.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center gap-3 p-5">
            <div className="row-id">
              <Mark monogram={initials(item.title)} name={item.title} logoUrl={assetUrl(item.image)} size={52} photo={item.photo} />
              <span className="min-w-0">
                <span className="block font-semibold break-words">{item.name}</span>
                <span className="block text-xs break-all text-silver">{item.path}</span>
              </span>
            </div>
            <div className="row-acts">
            <Link href={item.preview} className="btn !min-h-10">Preview</Link>
            {item.live ? (
              <ShareButton className="btn btn-primary !min-h-10" targets={[{ label: item.name, path: item.path, title: item.title, note: item.note ?? undefined }]} />
            ) : (
              <Link href={item.edit} className="btn !min-h-10">Publish to share</Link>
            )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
