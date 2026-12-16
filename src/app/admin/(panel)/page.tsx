import { ArrowRight, Building2, Camera, Check, ExternalLink, Share2, UserRound } from "lucide-react";
import Link from "next/link";
import { CopyButton } from "@/components/admin/copy-button";
import { TourButton } from "@/components/admin/tour";
import { Mark } from "@/components/mark";
import { requireMember } from "@/lib/admin/auth";
import { assetUrl, initials } from "@/lib/mapping";
import { brandedQr } from "@/lib/qr";
import { SITE_URL } from "@/lib/site";

const DAY = 86_400_000;
const IST = 5.5 * 3_600_000; // days are counted on Indian time
const TAPS = [["call", "Call"], ["whatsapp", "WhatsApp"], ["email", "Email"], ["vcard", "Save contact"], ["website", "Website"], ["share", "Share"], ["download", "Downloads"]] as const;

const dayName = (time: number) => new Date(time).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function Bars({ rows }: { rows: { label: string; value: number; href?: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="grid gap-3">
      {rows.map((row) => (
        <li key={row.href ?? row.label} className="bar-row">
          {row.href ? <Link href={row.href} className="truncate hover:text-champagne">{row.label}</Link> : <span className="truncate">{row.label}</span>}
          <span className="bar-track" aria-hidden><i style={{ width: `${(100 * row.value) / max}%` }} /></span>
          <span className="text-right tabular-nums">{row.value}</span>
        </li>
      ))}
    </ul>
  );
}

export default async function Overview() {
  const { supabase, accountId } = await requireMember();
  const now = Date.now();
  const today = Math.floor((now + IST) / DAY) * DAY - IST;
  const days = Array.from({ length: 14 }, (_, i) => today - (13 - i) * DAY);
  const weekAgo = new Date(today - 6 * DAY).toISOString();

  const events = () => supabase.from("analytics_events").select("id", { count: "exact", head: true }).eq("account_id", accountId);
  const count = async (query: PromiseLike<{ count: number | null }>) => (await query).count ?? 0;
  const leads = () => supabase.from("leads").select("id", { count: "exact", head: true }).eq("account_id", accountId);

  const [{ data: companies }, { data: profile }] = await Promise.all([
    supabase.from("businesses").select("id, company_name, status, logo_path, description, phone, email").eq("account_id", accountId),
    supabase.from("profiles").select("full_name, handle, status, photo_path, designation, statement, phone, whatsapp, email").eq("account_id", accountId).limit(1).maybeSingle(),
  ]);
  const list = companies ?? [];

  const [daily, taps, weekTaps, totalViews, byCompany, contacts, weekContacts, { data: recent }] = await Promise.all([
    Promise.all(days.map((start) => count(events().eq("event_type", "view").gte("occurred_at", new Date(start).toISOString()).lt("occurred_at", new Date(start + DAY).toISOString())))),
    Promise.all(TAPS.map(async ([kind, label]) => ({ label, value: await count(events().eq("event_type", kind)) }))),
    count(events().neq("event_type", "view").gte("occurred_at", weekAgo)),
    count(events().eq("event_type", "view")),
    Promise.all(list.map(async (c) => ({ label: c.company_name, href: `/admin/companies/${c.id}`, value: await count(events().eq("event_type", "view").eq("business_id", c.id)) }))),
    count(leads()),
    count(leads().gte("created_at", weekAgo)),
    supabase.from("leads").select("id, name, phone, email, source").eq("account_id", accountId).order("created_at", { ascending: false }).limit(4),
  ]);

  const companyPage = list[0] ? `/admin/companies/${list[0].id}` : "/admin/companies";
  const steps = [
    { done: !!profile?.photo_path, text: "Add your photograph", href: "/admin/profile" },
    { done: !!profile?.designation, text: "Add your designation", href: "/admin/profile" },
    { done: !!profile?.statement, text: "Write a short statement about you", href: "/admin/profile" },
    { done: !!(profile?.phone || profile?.whatsapp), text: "Add your phone or WhatsApp", href: "/admin/profile" },
    { done: !!profile?.email, text: "Add your email", href: "/admin/profile" },
    { done: profile?.status === "published", text: "Publish your profile", href: "/admin/profile" },
    { done: list.length > 0, text: "Add a company", href: "/admin/companies" },
    { done: list.some((c) => c.logo_path), text: "Upload a company logo", href: companyPage },
    { done: list.some((c) => c.description), text: "Describe a company", href: companyPage },
    { done: list.some((c) => c.phone || c.email), text: "Add a company phone or email", href: companyPage },
  ];
  const left = steps.filter((s) => !s.done);
  const percent = Math.round((100 * (steps.length - left.length)) / steps.length);

  const live = profile?.status === "published";
  const link = profile ? `${SITE_URL}/u/${profile.handle}` : "";
  const hour = new Date(now + IST).getUTCHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const peak = Math.max(...daily);
  const weekViews = daily.slice(-7).reduce((a, b) => a + b, 0);
  const published = list.filter((c) => c.status === "published").length;
  const stats = [
    { label: "Page visits", value: totalViews, note: `${weekViews} in the last 7 days` },
    { label: "Button taps", value: taps.reduce((sum, t) => sum + t.value, 0), note: `${weekTaps} in the last 7 days` },
    { label: "Contacts", value: contacts, note: `${weekContacts} in the last 7 days`, href: "/admin/saved" },
    { label: "Companies live", value: published, note: `of ${list.length} added`, href: "/admin/companies" },
  ];
  const actions = [
    { label: "Add a company", href: "/admin/companies", Icon: Building2 },
    { label: "Edit my profile", href: "/admin/profile", Icon: UserRound },
    { label: "Scan a card", href: "/admin/saved", Icon: Camera },
    { label: "Share my page", href: "/admin/sharing", Icon: Share2 },
  ];

  return (
    <>
      <div className="flex flex-wrap items-end gap-3">
        <div className="mr-auto">
          <p className="eyebrow">{new Date(now).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" })}</p>
          <h1 className="home-title mt-2">{greeting}{profile ? `, ${profile.full_name.split(" ")[0]}` : ""}</h1>
        </div>
        <TourButton />
      </div>

      {profile && (
        <section className="home-hero">
          <div className="min-w-0">
            <div className="flex items-center gap-4">
              <Mark monogram={initials(profile.full_name)} name={profile.full_name} logoUrl={assetUrl(profile.photo_path)} size={64} photo />
              <div className="min-w-0">
                <p className="truncate font-display text-xl">{profile.full_name}</p>
                <p className={`home-status ${live ? "is-live" : ""}`}>{live ? "Your page is live" : "Draft, only you can see it"}</p>
              </div>
            </div>
            <p className="mt-6 text-sm break-all text-silver">{link}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {live ? (
                <>
                  <CopyButton text={link} />
                  <a className="btn" href={`/u/${profile.handle}`} target="_blank"><ExternalLink size={14} aria-hidden /> Open</a>
                </>
              ) : (
                <Link href="/admin/profile" className="btn btn-primary">Publish your profile</Link>
              )}
            </div>
          </div>
          {live && (
            <Link href="/admin/sharing" className="home-qr" aria-label="Open sharing and QR codes">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={brandedQr(link).src} alt="QR code for your page" />
            </Link>
          )}
        </section>
      )}

      <nav aria-label="Quick actions" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {actions.map(({ label, href, Icon }) => (
          <Link key={label} href={href} className="home-action">
            <Icon size={18} aria-hidden />
            <span>{label}</span>
          </Link>
        ))}
      </nav>

      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => {
          const body = (
            <>
              <span className="text-xs text-silver">{s.label}</span>
              <span className="home-figure">{s.value}</span>
              <span className="text-xs text-silver/70">{s.note}</span>
            </>
          );
          return (
            <li key={s.label}>
              {s.href ? <Link href={s.href} className="panel home-stat">{body}</Link> : <div className="panel home-stat">{body}</div>}
            </li>
          );
        })}
      </ul>

      <section className="panel p-5 md:p-7">
        <h2 className="block-title">Visits, last 14 days</h2>
        <p className="mt-1 text-sm text-silver">{peak ? `Busiest day: ${dayName(days[daily.indexOf(peak)])}, ${plural(peak, "visit")}.` : "No visits yet. Share your link to see them here."}</p>
        <div className="chart mt-6" aria-hidden>
          {daily.map((value, i) => (
            <div key={days[i]} className="chart-col" tabIndex={0}>
              <span className="chart-tip">{plural(value, "visit")} · {dayName(days[i])}</span>
              <i style={{ height: value ? `${Math.max(4, (100 * value) / peak)}%` : 0 }} />
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-xs text-silver/70" aria-hidden>
          <span>{dayName(days[0])}</span><span>{dayName(days[7])}</span><span>Today</span>
        </div>
        <table className="sr-only">
          <caption>Visits on each of the last 14 days</caption>
          <tbody>{daily.map((value, i) => (<tr key={days[i]}><th scope="row">{dayName(days[i])}</th><td>{value}</td></tr>))}</tbody>
        </table>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        {left.length > 0 && (
          <section className="panel p-5 md:p-7">
            <div className="flex items-center gap-4">
              <div className="ring" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Page completeness" style={{ "--done": percent } as React.CSSProperties}>
                <span>{percent}%</span>
              </div>
              <div>
                <h2 className="block-title">Finish your page</h2>
                <p className="mt-1 text-sm text-silver">{plural(left.length, "step")} left</p>
              </div>
            </div>
            <ul className="mt-4 divide-y divide-white/8">
              {left.slice(0, 4).map((s) => (
                <li key={s.text}>
                  <Link href={s.href} className="flex min-h-12 items-center justify-between gap-3 text-sm hover:text-champagne">
                    {s.text} <ArrowRight size={14} aria-hidden className="flex-none text-gold" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="panel p-5 md:p-7">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="block-title">New contacts</h2>
            <Link href="/admin/saved" className="text-xs text-champagne">See all</Link>
          </div>
          {!recent?.length && (
            <p className="mt-3 flex gap-3 text-sm text-silver"><Check size={16} aria-hidden className="mt-0.5 flex-none text-gold" /> When a visitor shares their details, or you scan a card, they appear here.</p>
          )}
          <ul className="mt-2 divide-y divide-white/8">
            {(recent ?? []).map((lead) => (
              <li key={lead.id} className="flex items-center gap-3 py-3">
                <span className="home-initials" aria-hidden>{initials(lead.name)}</span>
                <span className="min-w-0 text-sm">
                  <span className="block truncate font-semibold">{lead.name}</span>
                  <span className="block truncate text-xs text-silver">{lead.phone || lead.email} · {lead.source === "scan" ? "scanned" : "shared with you"}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel p-5 md:p-7">
          <h2 className="block-title">What visitors tap</h2>
          <p className="mt-1 mb-4 text-sm text-silver">All time, across your pages.</p>
          <Bars rows={[...taps].sort((a, b) => b.value - a.value)} />
        </section>

        <section className="panel p-5 md:p-7">
          <h2 className="block-title">Visits by company</h2>
          <p className="mt-1 mb-4 text-sm text-silver">{byCompany.length ? "All time." : "Add a company to see how often it is visited."}</p>
          <Bars rows={byCompany.sort((a, b) => b.value - a.value)} />
        </section>
      </div>
    </>
  );
}
