import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/admin/confirm-button";
import { CopyButton } from "@/components/admin/copy-button";
import { Field } from "@/components/admin/fields";
import { AdminForm } from "@/components/admin/form";
import { ImageUpload } from "@/components/admin/uploads";
import { requireMember } from "@/lib/admin/auth";
import { deleteTeamMember, newMemberLink, saveTeamMember } from "@/lib/admin/team";
import { assetUrl } from "@/lib/mapping";
import { SITE_URL } from "@/lib/site";

export default async function EditMember({ params }: { params: Promise<{ id: string; member: string }> }) {
  const { id, member } = await params;
  const { supabase, accountId } = await requireMember();
  const { data: m } = await supabase.from("team_members").select("*").eq("id", member).eq("business_id", id).eq("account_id", accountId).maybeSingle();
  if (!m) notFound();
  const link = `${SITE_URL}/p/${m.number}`;

  return (
    <>
      <Link href={`/admin/companies/${id}`} className="text-sm text-silver">← Back to the company</Link>
      <h1 className="page-title">{m.name}</h1>

      <section className="panel flex flex-wrap items-center gap-3 p-5">
        <p className="row-id text-sm break-all">{link}</p>
        <div className="row-acts">
        <CopyButton text={link} />
        <a href={`/p/${m.number}`} target="_blank" className="btn">Open card</a>
        <ActionButton action={newMemberLink.bind(null, m.id)} question="Make a new link? The old link and QR code will stop working.">New link</ActionButton>
        </div>
        <p className="w-full text-xs text-silver">The card opens only while the company is published.</p>
      </section>

      <section className="panel p-5 md:p-7">
        <ImageUpload kind="member" id={m.id} folder={`${accountId}/${id}`} label="Photograph" current={assetUrl(m.photo_path)} />
      </section>

      <AdminForm action={saveTeamMember.bind(null, m.id)} submit="Save card" sticky>
        <section className="panel grid gap-4 p-5 md:grid-cols-2 md:p-7">
          <Field label="Name" name="name" required maxLength={80} defaultValue={m.name} />
          <Field label="Designation" name="designation" maxLength={120} defaultValue={m.designation ?? ""} />
          <Field label="Phone" name="phone" type="tel" defaultValue={m.phone ?? ""} placeholder="+91 98765 43210" />
          <Field label="WhatsApp" name="whatsapp" type="tel" defaultValue={m.whatsapp ?? ""} placeholder="+91 98765 43210" />
          <Field label="Email" name="email" inputMode="email" defaultValue={m.email ?? ""} />
          <Field label="LinkedIn" name="linkedin_url" inputMode="url" defaultValue={m.linkedin_url ?? ""} />
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input type="checkbox" name="published" defaultChecked={m.published} className="size-5 accent-gold" />
            Card is live
          </label>
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input type="checkbox" name="show_on_company" defaultChecked={m.show_on_company} className="size-5 accent-gold" />
            Show on the company page
          </label>
        </section>
      </AdminForm>

      <section className="panel flex flex-wrap items-center gap-3 p-5">
        <h2 className="block-title mr-auto">Remove</h2>
        <ActionButton className="btn !border-red-400/50 !text-red-300" action={deleteTeamMember.bind(null, id, m.id)} question={`Permanently delete ${m.name}'s card? This cannot be undone.`}>
          Delete card
        </ActionButton>
      </section>
    </>
  );
}
