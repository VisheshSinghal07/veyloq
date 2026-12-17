import Link from "next/link";
import { ActionButton } from "@/components/admin/confirm-button";
import { CopyButton } from "@/components/admin/copy-button";
import { Area, Block, Field } from "@/components/admin/fields";
import { AdminForm } from "@/components/admin/form";
import { Numbers } from "@/components/admin/numbers";
import { Rows } from "@/components/admin/rows";
import { ImageUpload } from "@/components/admin/uploads";
import { deleteMyAccount, newProfileLink, saveProfile } from "@/lib/admin/actions";
import { requireMember } from "@/lib/admin/auth";
import { assetUrl, type ProfileRow } from "@/lib/mapping";
import { SITE_URL } from "@/lib/site";

export default async function EditProfile() {
  const { supabase, accountId } = await requireMember();
  const { data } = await supabase.from("profiles").select("*").eq("account_id", accountId).limit(1).maybeSingle();
  if (!data) return <p className="text-silver">No profile exists for this account. Run the setup script described in README.md.</p>;
  const p = data as ProfileRow;

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="page-title mr-auto">My profile</h1>
        <span className={`badge badge-${p.status}`}>{p.status}</span>
        <Link href="/admin/preview" className="btn w-full justify-center sm:w-auto">Preview</Link>
      </div>

      <section className="panel flex flex-wrap items-center gap-3 p-5">
        <p className="row-id text-sm break-all">{SITE_URL}/u/{p.handle}</p>
        <div className="row-acts">
          <CopyButton text={`${SITE_URL}/u/${p.handle}`} />
          <ActionButton action={newProfileLink} question="Make a new link? The old link and QR code will stop working.">New link</ActionButton>
        </div>
      </section>

      <section className="panel grid gap-5 p-5 md:grid-cols-2 md:p-7">
        <ImageUpload kind="photo" id={p.id} folder={`${accountId}/profile`} label="Photograph" current={assetUrl(p.photo_path)} />
        <div className="grid content-start gap-2">
          <ImageUpload kind="group_logo" id={p.id} folder={`${accountId}/profile`} label="Group logo" current={assetUrl(p.group_logo_path ?? null)} />
          <span className="hint">Shown at the top left with your group name. Add the group name below.</span>
        </div>
      </section>

      <AdminForm action={saveProfile} submit="Save profile" sticky>
        <Block title="Introduction">
          <Field label="Name" name="full_name" required maxLength={80} defaultValue={p.full_name} />
          <Field label="Designation" name="designation" maxLength={120} defaultValue={p.designation ?? ""} />
          <Field label="Group name" name="group_name" maxLength={80} defaultValue={p.group_name ?? ""} />
          <Field label="Headline" name="headline" maxLength={120} defaultValue={p.headline ?? ""} />
          <Area label="Short statement" name="statement" maxLength={300} rows={2} defaultValue={p.statement ?? ""} />
          <Area label="Professional background" name="background" maxLength={2000} rows={5} defaultValue={p.background ?? ""} />
          <Area label="Business interests" name="interests" defaultValue={p.interests.join("\n")} hint="One per line." />
        </Block>

        <Block title="Achievements">
          <Rows name="achievements" limit={3} addLabel="Add achievement"
            columns={[{ key: "value", label: "Number, e.g. 25+", max: 12 }, { key: "label", label: "Label, e.g. Years in business", max: 40 }]}
            initial={p.achievements} />
        </Block>

        <Block title="Contact">
          <Field label="Phone" name="phone" type="tel" defaultValue={p.phone ?? ""} />
          <Field label="WhatsApp" name="whatsapp" type="tel" defaultValue={p.whatsapp ?? ""} />
          <Numbers initial={p.extra_numbers ?? []} />
          <Field label="Email" name="email" inputMode="email" defaultValue={p.email ?? ""} />
          <Field label="LinkedIn" name="linkedin_url" inputMode="url" defaultValue={p.linkedin_url ?? ""} />
          <Area label="Office address" name="office_address" maxLength={300} rows={2} defaultValue={p.office_address ?? ""} />
        </Block>

        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" name="published" defaultChecked={p.status === "published"} className="size-5 accent-gold" />
          Published (visible to anyone with the link)
        </label>
      </AdminForm>

      <section className="panel grid gap-4 p-5 md:p-7">
        <h2 className="block-title">Delete my account</h2>
        <p className="text-sm text-silver">Permanently removes your sign-in, your pages, companies, documents and the details people shared with you. This cannot be undone.</p>
        <AdminForm action={deleteMyAccount} submit="Delete my account">
          <Field label="Type DELETE to confirm" name="confirm" autoComplete="off" maxLength={10} wide />
        </AdminForm>
      </section>
    </>
  );
}
