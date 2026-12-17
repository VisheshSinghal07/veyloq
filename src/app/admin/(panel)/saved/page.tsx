import { Download, ExternalLink } from "lucide-react";
import { cookies } from "next/headers";
import { ActionButton } from "@/components/admin/confirm-button";
import { Contacts } from "@/components/admin/contacts";
import { Field } from "@/components/admin/fields";
import { AdminForm } from "@/components/admin/form";
import { ScanCard } from "@/components/admin/scan-card";
import { Mark } from "@/components/mark";
import { requireMember } from "@/lib/admin/auth";
import { dismissPending, removeSaved, saveFromLink, savePending } from "@/lib/admin/saved";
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
    .from("leads").select("id, name, phone, email, note, source, status, created_at").eq("account_id", accountId).order("created_at", { ascending: false }).limit(1000);
  const { data: me } = await supabase.from("profiles").select("full_name").eq("account_id", accountId).limit(1).maybeSingle();
  const contacts = (leads ?? []).map(({ created_at, source, ...lead }) => ({
    ...lead,
    scanned: source === "scan",
    date: new Date(created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }),
  }));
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
        <Contacts contacts={contacts} from={me?.full_name} />
      </section>

      <h2 className="block-title">Saved by you</h2>

      {waiting && pending && (
        <section className="panel flex flex-wrap items-center gap-4 p-5">
          <div className="row-id">
            <Mark monogram={waiting.monogram} name={waiting.name} logoUrl={waiting.image} photo={waiting.person} />
            <p className="min-w-0 break-words">
              <span className="block font-semibold">Save {waiting.name}?</span>
              <span className="text-xs text-silver">{waiting.detail}</span>
            </p>
          </div>
          <div className="row-acts">
            <ActionButton className="btn btn-primary" action={savePending.bind(null, pending)}>Save</ActionButton>
            <ActionButton action={dismissPending}>Not now</ActionButton>
          </div>
        </section>
      )}

      {saved.length === 0 ? (
        <p className="text-sm text-silver">Nothing saved yet. Press &ldquo;Save profile&rdquo; on a page someone shares with you, or paste its link below.</p>
      ) : (
        <ul className="panel divide-y divide-white/8">
          {saved.map(({ number, card }) => (
            <li key={number} className="flex flex-wrap items-center gap-3 p-5">
              {card ? (
                <div className="row-id">
                  <Mark monogram={card.monogram} name={card.name} logoUrl={card.image} photo={card.person} />
                  <p className="min-w-0 break-words">
                    <span className="block font-semibold">{card.name}</span>
                    <span className="text-xs text-silver">{card.detail}</span>
                  </p>
                </div>
              ) : (
                <p className="row-id text-sm text-silver">This page is no longer available.</p>
              )}
              <div className="row-acts">
                {card && <a href={card.path} target="_blank" className="btn !min-h-10"><ExternalLink size={14} aria-hidden /> Open</a>}
                {card && <a href={`${card.path}/contact.vcf`} className="btn !min-h-10"><Download size={14} aria-hidden /> Save contact</a>}
                <ActionButton className="btn !min-h-10" action={removeSaved.bind(null, number)} question={`Remove ${card?.name ?? "this page"} from your saved list?`}>Remove</ActionButton>
              </div>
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
