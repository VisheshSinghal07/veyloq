// What a visitor may see of a page, and the pages a signed-in person has kept.
import AsyncStorage from "@react-native-async-storage/async-storage";
// The website's sample pages live in its code, not the database, and are never counted.
const isDemo = (number: string) => /^11111111\d\d$/.test(number);
import { pageUrl, type Target } from "./link";
import { assetUrl, supabase } from "./supabase";

export type Card = Target & {
  name: string;
  detail: string;
  about: string;
  image?: string;
  square: boolean;
  phone?: string;
  whatsapp?: string;
  email?: string;
  website?: string;
  address?: string;
  mapsUrl?: string;
  company?: string;
  title?: string;
  companies: { name: string; detail: string; number: string; image?: string }[];
};

const opt = (value: unknown) => (typeof value === "string" && value ? value : undefined);
const join = (...parts: unknown[]) => parts.filter(Boolean).join(" · ");

async function ask(fn: string, args: Record<string, string>) {
  const { data, error } = await supabase.rpc(fn, args, { get: true });
  if (error) throw new Error("Could not load this page. Check your connection.");
  return data;
}

async function fetchCard({ kind, number }: Target): Promise<Card | null> {
  if (kind === "company") {
    const b = await ask("public_company", { target_slug: number });
    if (!b?.slug) return null;
    return {
      kind, number, name: b.company_name, detail: b.tagline || b.industry || "", about: b.description || b.about || "",
      image: assetUrl(b.logo_path), square: true, phone: opt(b.phone), whatsapp: opt(b.whatsapp), email: opt(b.email),
      website: opt(b.website), address: opt(b.address), mapsUrl: opt(b.maps_url), company: b.company_name, companies: [],
    };
  }
  if (kind === "member") {
    const m = await ask("public_member", { target_number: number });
    if (!m?.number) return null;
    return {
      kind, number, name: m.name, detail: join(m.designation, m.company.company_name), about: "", image: assetUrl(m.photo_path),
      square: false, phone: opt(m.phone), whatsapp: opt(m.whatsapp), email: opt(m.email), website: opt(m.company.website),
      address: opt(m.company.address), mapsUrl: opt(m.company.maps_url), company: m.company.company_name, title: opt(m.designation), companies: [],
    };
  }
  const p = await ask("public_profile", { target_handle: number });
  if (!p?.handle) return null;
  const featured = (await ask("public_featured", { target_handle: number })) ?? [];
  return {
    kind, number, name: p.full_name, detail: join(p.designation, p.group_name), about: p.statement || p.headline || "",
    image: assetUrl(p.photo_path), square: false, phone: opt(p.phone), whatsapp: opt(p.whatsapp), email: opt(p.email),
    address: opt(p.office_address), company: opt(p.group_name), title: opt(p.designation),
    companies: featured.map((b: Record<string, string>) => ({ name: b.company_name, detail: b.tagline || b.industry || "", number: b.slug, image: assetUrl(b.logo_path) })),
  };
}

const cacheKey = (t: Target) => `veyloq.card.${t.kind}.${t.number}`;

/** The page as it is now, or the copy kept from last time when there is no connection. */
export async function loadCard(target: Target): Promise<{ card: Card | null; old: boolean }> {
  try {
    const card = await fetchCard(target);
    if (card) AsyncStorage.setItem(cacheKey(target), JSON.stringify(card)).catch(() => {});
    else AsyncStorage.removeItem(cacheKey(target)).catch(() => {});
    return { card, old: false };
  } catch (error) {
    const kept = await AsyncStorage.getItem(cacheKey(target));
    if (kept) return { card: JSON.parse(kept) as Card, old: true };
    throw error;
  }
}

const counted = new Set<string>();

/** Adds to the owner's visit numbers, once for each kind while the app is open, as the website does per tab. */
export function count(target: Target, kind: "view" | "call" | "whatsapp" | "email" | "website" | "vcard" | "share") {
  const key = `${target.number}:${kind}`;
  if (isDemo(target.number) || counted.has(key)) return;
  counted.add(key);
  const [fn, args] = kind !== "view" || target.kind === "member"
    ? ["record_tap", { target_number: target.number, kind }]
    : target.kind === "company"
      ? ["record_event", { target_slug: target.number, kind }]
      : ["record_profile_view", { target_handle: target.number }];
  supabase.rpc(fn as string, args as object).then(() => {}, () => {});
}

export async function isSaved(number: string) {
  const { data } = await supabase.from("saved_pages").select("number").eq("number", number).maybeSingle();
  return Boolean(data);
}

export async function setSaved({ kind, number }: Target, keep: boolean) {
  const { error } = keep
    ? await supabase.from("saved_pages").insert({ number, kind })
    : await supabase.from("saved_pages").delete().eq("number", number);
  // Saving something already saved is not a failure.
  if (error && error.code !== "23505") throw new Error(error.message.includes("200") ? "You can save up to 200 pages." : "Could not do that. Check your connection.");
}

const LIST = "veyloq.saved";

/** Newest first. A page its owner has taken down is left out. */
export async function loadSaved(accountId: string): Promise<{ cards: Card[]; old: boolean }> {
  const { data, error } = await supabase.from("saved_pages").select("number, kind").order("created_at", { ascending: false });
  if (error) {
    const kept = await AsyncStorage.getItem(`${LIST}.${accountId}`);
    if (kept) return { cards: JSON.parse(kept) as Card[], old: true };
    throw new Error("Could not load your saved pages. Check your connection.");
  }
  const found = await Promise.all((data as Target[]).map((t) => loadCard(t).then((r) => r.card, () => null)));
  const cards = found.filter((c): c is Card => Boolean(c));
  AsyncStorage.setItem(`${LIST}.${accountId}`, JSON.stringify(cards)).catch(() => {});
  return { cards, old: false };
}

export const shareText = (card: Card) => `${card.name}\n${pageUrl(card)}`;
