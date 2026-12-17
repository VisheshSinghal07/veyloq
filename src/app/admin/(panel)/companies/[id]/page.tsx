import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/admin/confirm-button";
import { CopyButton } from "@/components/admin/copy-button";
import { Area, Block, Field } from "@/components/admin/fields";
import { AdminForm } from "@/components/admin/form";
import { Mark } from "@/components/mark";
import { GalleryUpload } from "@/components/admin/gallery-upload";
import { Numbers } from "@/components/admin/numbers";
import { Rows } from "@/components/admin/rows";
import { Tabs } from "@/components/admin/tabs";
import { DocumentUpload, ImageUpload } from "@/components/admin/uploads";
import { deleteCompany, deleteDocument, newCompanyLink, saveCompany, setCompanyStatus, setDocumentVisibility } from "@/lib/admin/actions";
import { requireMember } from "@/lib/admin/auth";
import { PLATFORMS } from "@/lib/admin/schema";
import { addTeamMember } from "@/lib/admin/team";
import { assetUrl, initials, BUSINESS_SELECT, type BusinessRow } from "@/lib/mapping";
import { SITE_URL } from "@/lib/site";

export default async function EditCompany({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, accountId, role } = await requireMember();
  const { data } = await supabase.from("businesses").select(BUSINESS_SELECT).eq("id", id).eq("account_id", accountId).maybeSingle();
  if (!data) notFound();
  const c = data as BusinessRow;

  const folder = `${accountId}/${c.id}`;
  const bySort = <T extends { sort_order: number }>(list: T[]) => [...list].sort((a, b) => a.sort_order - b.sort_order);
  const linkFor = (platform: string) => c.business_links.find((l) => l.platform === platform)?.url ?? "";

  return (
    <>
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
        <h1 className="page-title mr-auto min-w-0 break-words">{c.company_name}</h1>
        <span className={`badge badge-${c.status}`}>{c.status}</span>
      </div>

      <section className="panel flex flex-wrap items-center gap-3 p-5">
        <div className="row-acts !ml-0">
        <Link href={`/admin/preview/${c.slug}`} className="btn">Preview</Link>
        {c.status !== "published" ? (
          <ActionButton className="btn btn-primary" action={setCompanyStatus.bind(null, c.id, "published")}>Publish</ActionButton>
        ) : (
          <>
            <a href={`/${c.slug}`} target="_blank" className="btn">Open live page</a>
            <ActionButton action={setCompanyStatus.bind(null, c.id, "draft")} question="Take this page offline? Shared links will stop working until you publish again.">Unpublish</ActionButton>
          </>
        )}
        </div>
        <div className="flex w-full flex-wrap items-center gap-3">
          <p className="row-id text-sm break-all">{SITE_URL}/{c.slug}</p>
          <div className="row-acts">
          <CopyButton text={`${SITE_URL}/${c.slug}`} />
          <ActionButton action={newCompanyLink.bind(null, c.id)} question="Make a new link? The old link and QR code will stop working.">New link</ActionButton>
          </div>
        </div>
        <p className="w-full text-xs text-silver">Save your changes first. Changes to a published company appear on the live page as soon as you save.</p>
      </section>

      <Tabs tabs={[{ id: "details", label: "Details" }, { id: "contact", label: "Contact" }, { id: "media", label: "Media" }, { id: "documents", label: "Documents" }, { id: "team", label: "Team" }]}>
      <div data-tab="details contact">
      <AdminForm action={saveCompany.bind(null, c.id)} submit="Save changes" sticky>
        <Block tab="details" title="Identity">
          <Field label="Company name" name="company_name" required maxLength={80} defaultValue={c.company_name} />
          <Field label="Industry" name="industry" maxLength={60} defaultValue={c.industry ?? ""} />
          <Field label="Your designation here" name="designation" maxLength={120} defaultValue={c.designation ?? ""} placeholder="Managing Director" hint="Shown with your name on this company's page." />
          <Field label="Monogram" name="monogram" maxLength={3} defaultValue={c.monogram ?? ""} hint="Shown when there is no logo." />
          <Field label="Tagline" name="tagline" maxLength={120} wide defaultValue={c.tagline ?? ""} />
          <Field label="Primary brand colour" name="brand_primary_colour" type="color" defaultValue={c.brand_primary_colour} hint="Buttons and accents. Leave both colours as they are to follow your Customize look." />
          <Field label="Background tint" name="brand_secondary_colour" type="color" defaultValue={c.brand_secondary_colour} hint="Pick a very dark shade so text stays readable." />
        </Block>

        <Block tab="details" title="Introduction">
          <Area label="Short description" name="description" maxLength={240} rows={2} defaultValue={c.description ?? ""} />
          <Area label="About the company" name="about" maxLength={3000} rows={6} defaultValue={c.about ?? ""} />
          <Area label="Highlights" name="highlights" defaultValue={c.highlights.join("\n")} hint="One per line." />
          <Area label="Certifications" name="certifications" defaultValue={c.certifications.join("\n")} hint="One per line." />
        </Block>

        <Block tab="details" title="Products and services">
          <Field label="Section heading" name="offerings_title" maxLength={60} wide defaultValue={c.offerings_title ?? ""} placeholder="Services" />
          <Rows name="offerings" limit={24} addLabel="Add product or service"
            columns={[{ key: "name", label: "Name", max: 80 }, { key: "description", label: "Short description", max: 300 }]}
            photo={{ folder, base: assetUrl("")! }}
            initial={bySort(c.business_offerings).map((o) => ({ name: o.name, description: o.description ?? "", image_path: o.image_path ?? "" }))} />
        </Block>

        <Block tab="contact" title="Contact">
          <Field label="Phone" name="phone" type="tel" defaultValue={c.phone ?? ""} placeholder="+91 98765 43210" />
          <Field label="WhatsApp" name="whatsapp" type="tel" defaultValue={c.whatsapp ?? ""} placeholder="+91 98765 43210" />
          <Numbers initial={c.extra_numbers ?? []} />
          <Field label="Email" name="email" inputMode="email" defaultValue={c.email ?? ""} />
          <Field label="Website" name="website" inputMode="url" defaultValue={c.website ?? ""} placeholder="company.com" />
          <Area label="Office address" name="address" maxLength={300} rows={2} defaultValue={c.address ?? ""} />
          <Field label="Google Maps link" name="maps_url" inputMode="url" wide defaultValue={c.maps_url ?? ""} />
          {PLATFORMS.map((p) => (<Field key={p} label={p} name={`link_${p}`} inputMode="url" defaultValue={linkFor(p)} />))}
        </Block>

        <Block tab="details" title="Visibility">
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input type="checkbox" name="show_on_master_profile" defaultChecked={c.show_on_master_profile} className="size-5 accent-gold" />
            Show on the main profile
          </label>
          <Field label="Position in the list" name="sort_order" type="number" min={0} max={999} defaultValue={c.sort_order} hint="Lower numbers come first." />
        </Block>
      </AdminForm>
      </div>

      <section data-tab="media" className="panel grid gap-5 p-5 md:grid-cols-2 md:p-7">
        <h2 className="block-title md:col-span-2">Logo and banner</h2>
        <ImageUpload kind="logo" id={c.id} folder={folder} label="Logo" current={assetUrl(c.logo_path)} />
        <ImageUpload kind="banner" id={c.id} folder={folder} label="Banner" current={assetUrl(c.banner_path)} />
        <GalleryUpload businessId={c.id} folder={folder} photos={(c.gallery ?? []).map((g) => ({ path: g.path, url: assetUrl(g.path)! }))} />
      </section>

      <section data-tab="documents" className="panel grid gap-5 p-5 md:p-7">
        <h2 className="block-title">Catalogues and documents</h2>
        <ul className="divide-y divide-white/8">
          {bySort(c.business_documents).map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-3 py-3">
              <a href={`/files/${d.id}`} target="_blank" className="row-id text-sm font-semibold break-all hover:text-champagne">{d.document_name}</a>
              <div className="row-acts">
              <span className="badge">{d.is_public ? "visible" : "hidden"}</span>
              <ActionButton className="btn !min-h-10" action={setDocumentVisibility.bind(null, c.id, d.id, !d.is_public)}>{d.is_public ? "Hide" : "Show"}</ActionButton>
              <ActionButton className="btn !min-h-10" action={deleteDocument.bind(null, c.id, d.id)} question={`Permanently delete "${d.document_name}"?`}>Delete</ActionButton>
              </div>
            </li>
          ))}
          {!c.business_documents.length && <li className="py-3 text-sm text-silver">No documents yet.</li>}
        </ul>
        <DocumentUpload businessId={c.id} folder={folder} />
      </section>

      <section data-tab="team" className="panel grid gap-5 p-5 md:p-7">
        <h2 className="block-title">Team cards</h2>
        <p className="text-sm text-silver">Give each person their own card and link, with this company&apos;s name and logo.</p>
        <ul className="divide-y divide-white/8">
          {(c.team_members ?? []).map((m) => (
            <li key={m.number} className="flex flex-wrap items-center gap-3 py-3">
              <div className="row-id">
                <Mark monogram={initials(m.name)} name={m.name} logoUrl={assetUrl(m.photo_path)} size={44} photo />
                <p className="min-w-0 text-sm break-words">
                  <span className="block font-semibold">{m.name}</span>
                  <span className="block text-silver">{m.designation}</span>
                </p>
              </div>
              <div className="row-acts">
              <span className="badge">{m.published ? "live" : "off"}</span>
              <CopyButton text={`${SITE_URL}/p/${m.number}`} />
              <Link className="btn !min-h-10" href={`/admin/companies/${c.id}/team/${m.id}`}>Edit</Link>
              </div>
            </li>
          ))}
          {!c.team_members?.length && <li className="py-3 text-sm text-silver">No team cards yet.</li>}
        </ul>
        <AdminForm action={addTeamMember.bind(null, c.id)} submit="Add team member">
          <div className="grid gap-4 md:grid-cols-2">
          <Field label="Name" name="name" required maxLength={80} />
          <Field label="Designation" name="designation" maxLength={120} />
          <Field label="Phone" name="phone" type="tel" placeholder="+91 98765 43210" />
          <Field label="WhatsApp" name="whatsapp" type="tel" placeholder="+91 98765 43210" />
          <Field label="Email" name="email" inputMode="email" />
          <input type="hidden" name="linkedin_url" value="" />
          </div>
        </AdminForm>
      </section>
      </Tabs>

      <section className="panel flex flex-wrap items-center gap-3 p-5">
        <h2 className="block-title mr-auto">Remove</h2>
        {c.status !== "archived" && (
          <ActionButton action={setCompanyStatus.bind(null, c.id, "archived")} question="Deactivate this company? It goes offline but nothing is deleted.">Deactivate</ActionButton>
        )}
        {role === "owner" && (
          <ActionButton className="btn !border-red-400/50 !text-red-300" action={deleteCompany.bind(null, c.id)} question={`Permanently delete ${c.company_name}, its images and documents? This cannot be undone.`}>
            Delete company
          </ActionButton>
        )}
      </section>
    </>
  );
}
