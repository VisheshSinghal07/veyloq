import { Download, ExternalLink } from "lucide-react";
import { cookies } from "next/headers";
import { ActionButton } from "@/components/admin/confirm-button";
import { Field } from "@/components/admin/fields";
import { AdminForm } from "@/components/admin/form";
import { ScanCard } from "@/components/admin/scan-card";
import { Mark } from "@/components/mark";
import { requireMember } from "@/lib/admin/auth";
import { dismissPending, removeLead, removeSaved, saveFromLink, savePending } from "@/lib/admin/saved";
import { mailHref } from "@/lib/links";
import { assetUrl, toBusiness, toProfile, initials, type BusinessRow, type ProfileRow } from "@/lib/mapping";
import { pageNumber, PENDING_SAVE } from "@/lib/saved";

type Card = { name: string; detail: string; monogram: string; image?: string; path: string; person?: boolean };
type Supabase = Awaited<ReturnType<typeof requireMember>>["supabase"];

/** What the page shows today, or nothing if its owner has taken it away. */
async function look(supabase: Supabase, kind: string, number: string): Promise<Card | null> {
  if (kind === "profile") {
    const { data } = await supabase.rpc("public_profile", { target_handle: number }, { get: true });
    if (!data?.handle) return null;
    const p = toProfile(data as ProfileRow);
    return { name: p.fullName, detail: [p.designation, p.groupName].filter(Boolean).join(" · "), monogram: initials(p.fullName), image: p.photoUrl, path: `/u/${number}`, person: true };
  }
  if (kind === "member") {
    const { data } = await supabase.rpc("public_member", { target_number: number }, { get: true });
    if (!data?.number) return null;
    const detail = [data.designation, data.company.company_name].filter(Boolean).join(" · ");
    return { name: data.name, detail, monogram: initials(data.name), image: assetUrl(data.photo_path), path: `/p/${number}`, person: true };
  }
  const { data } = await supabase.rpc("public_company", { target_slug: number }, { get: true });
  if (!data?.slug) return null;
  const b = toBusiness(data as BusinessRow);
  const person = [b.ownerName, b.designation].filter(Boolean).join(", ");
  return { name: b.companyName, detail: person || b.tagline || b.industry, monogram: b.monogram, image: b.logoUrl, path: `/${number}` };
}

export default async function Saved({ searchParams }: { searchParams: Promise<{ add?: string }> }) {
  const { supabase, user, accountId } = await requireMember();
  const pending = pageNumber((await searchParams).add ?? (await cookies()).get(PENDING_SAVE)?.value);
  const { data: rows } = await supabase
    .from("saved_pages").select("number, kind").eq("user_id", user.id).order("created_at", { ascending: false });
  const { data: leads } = await supabase
    .from("leads").select("id, name, phone, email, note, source, created_at").eq("account_id", accountId).order("created_at", { ascending: false }).limit(200);
  const saved = await Promise.all((rows ?? []).map(async (row) => ({ ...row, card: await look(supabase, row.kind, row.number) })));

  const waiting = pending && !saved.some((s) => s.number === pending)
    ? (await look(supabase, "profile", pending)) ?? (await look(supabase, "company", pending)) ?? (await look(supabase, "member", pending))
    : null;

  return (
    <>
      <h1 className="page-title">Contacts</h1>

      <ScanCard />

      <section className="panel p-5 md:p-7">
        <h2 className="block-title">Your contacts</h2>
        {!leads?.length && <p className="mt-2 text-sm text-silver">No one yet. Visitors can press &ldquo;Share your details&rdquo; on your published pages.</p>}
        <ul className="mt-2 divide-y divide-white/8">
          {(leads ?? []).map((lead) => (
            <li key={lead.id} className="flex flex-wrap items-center gap-3 py-4">
              <p className="mr-auto min-w-0 text-sm break-words">
                <span className="block font-semibold">{lead.name}</span>
                <span className="block text-silver">{[lead.phone, lead.email].filter(Boolean).join(" · ")}</span>
                {lead.note && <span className="block text-silver">{lead.note}</span>}
                <span className="block text-xs text-silver/70">{new Date(lead.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })} · {lead.source === "scan" ? "Scanned card" : "Shared with you"}</span>
              </p>
              {lead.phone && <a className="btn !min-h-10" href={`tel:${lead.phone.replace(/[^\d+]/g, "")}`}>Call</a>}
              {lead.email && <a className="btn !min-h-10" href={mailHref(lead.email)}>Email</a>}
              <ActionButton className="btn !min-h-10" action={removeLead.bind(null, lead.id)} question={`Permanently delete ${lead.name}'s details?`}>Delete</ActionButton>
            </li>
          ))}
        </ul>
      </section>

      <h2 className="block-title">Saved by you</h2>

      {waiting && pending && (
        <section className="panel flex flex-wrap items-center gap-4 p-5">
          <Mark monogram={waiting.monogram} name={waiting.name} logoUrl={waiting.image} photo={waiting.person} />
          <p className="mr-auto min-w-0">
            <span className="block font-semibold">Save {waiting.name}?</span>
            <span className="text-xs text-silver">{waiting.detail}</span>
          </p>
          <ActionButton className="btn btn-primary" action={savePending.bind(null, pending)}>Save</ActionButton>
          <ActionButton action={dismissPending}>Not now</ActionButton>
        </section>
      )}

      {saved.length === 0 ? (
        <p className="text-sm text-silver">Nothing saved yet. Press &ldquo;Save profile&rdquo; on a page someone shares with you, or paste its link below.</p>
      ) : (
        <ul className="panel divide-y divide-white/8">
          {saved.map(({ number, card }) => (
            <li key={number} className="flex flex-wrap items-center gap-3 p-5">
              {card ? (
                <>
                  <Mark monogram={card.monogram} name={card.name} logoUrl={card.image} photo={card.person} />
                  <p className="mr-auto min-w-0">
                    <span className="block font-semibold">{card.name}</span>
                    <span className="text-xs text-silver">{card.detail}</span>
                  </p>
                  <a href={card.path} target="_blank" className="btn !min-h-10"><ExternalLink size={14} aria-hidden /> Open</a>
                  <a href={`${card.path}/contact.vcf`} className="btn !min-h-10"><Download size={14} aria-hidden /> Save contact</a>
                </>
              ) : (
                <p className="mr-auto text-sm text-silver">This page is no longer available.</p>
              )}
              <ActionButton className="btn !min-h-10" action={removeSaved.bind(null, number)} question={`Remove ${card?.name ?? "this page"} from your saved list?`}>Remove</ActionButton>
            </li>
          ))}
        </ul>
      )}

      <section className="panel grid gap-5 p-5 md:p-7">
        <h2 className="block-title">Add by link</h2>
        <AdminForm action={saveFromLink} submit="Save this page">
          <Field label="Link you were sent" name="link" required maxLength={200} placeholder="https://…/1234567890" wide />
        </AdminForm>
      </section>
    </>
  );
}
