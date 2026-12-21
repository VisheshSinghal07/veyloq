// Everything the signed-in person can see, loaded once, kept on the phone and refreshed in the background.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { File } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { SITE } from "./config";
import { assetUrl, supabase } from "./supabase";

export type Status = "draft" | "published" | "archived";
export type Profile = {
  id: string; handle: string; status: Status; full_name: string; designation: string | null; headline: string | null;
  statement: string | null; group_name: string | null; background: string | null; phone: string | null;
  whatsapp: string | null; email: string | null; linkedin_url: string | null; office_address: string | null; photo_path: string | null;
};
export type Company = {
  id: string; slug: string; status: Status; company_name: string; tagline: string | null; description: string | null;
  about: string | null; industry: string | null; designation: string | null; website: string | null; email: string | null;
  phone: string | null; whatsapp: string | null; address: string | null; logo_path: string | null;
};
export type Lead = {
  id: string; name: string; phone: string | null; email: string | null; note: string | null;
  source: "visitor" | "scan"; status: "new" | "contacted" | "done"; created_at: string;
};
export type Stats = { visits: number; taps: number; contacts: number; daily: number[] };
export type Data = { accountId: string; role: string; email: string; profile: Profile; companies: Company[]; leads: Lead[]; stats: Stats };

/** A page that can be shared or written to a card. */
export type Page = { id: string; kind: "profile" | "company"; name: string; note: string; url: string; live: boolean; image?: string };

export const pagesOf = (d: Data): Page[] => [
  { id: d.profile.id, kind: "profile", name: d.profile.full_name, note: "My profile", url: `${SITE}/u/${d.profile.handle}`, live: d.profile.status === "published", image: assetUrl(d.profile.photo_path) },
  ...d.companies.map((c): Page => ({ id: c.id, kind: "company", name: c.company_name, note: c.tagline || "Company page", url: `${SITE}/${c.slug}`, live: c.status === "published", image: assetUrl(c.logo_path) })),
];

const DAY = 86_400_000;
const IST = 5.5 * 3_600_000; // days are counted on Indian time, as on the website

async function fetchAll(): Promise<Data | "new"> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Signed out");
  const member = await supabase.from("account_members").select("account_id, role").eq("user_id", session.user.id).limit(1).maybeSingle();
  if (member.error) throw member.error;
  if (!member.data) return "new";
  const accountId = member.data.account_id as string;
  const today = Math.floor((Date.now() + IST) / DAY) * DAY - IST;
  const days = Array.from({ length: 14 }, (_, i) => today - (13 - i) * DAY);
  const events = () => supabase.from("analytics_events").select("id", { count: "exact", head: true }).eq("account_id", accountId);

  const [profile, companies, leads, visits, taps, contacts, daily] = await Promise.all([
    supabase.from("profiles").select("*").eq("account_id", accountId).limit(1).single(),
    supabase.from("businesses").select("*").eq("account_id", accountId).neq("status", "archived").order("sort_order").order("created_at"),
    supabase.from("leads").select("*").eq("account_id", accountId).order("created_at", { ascending: false }).limit(500),
    events().eq("event_type", "view"),
    events().neq("event_type", "view"),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("account_id", accountId),
    Promise.all(days.map((start) => events().eq("event_type", "view").gte("occurred_at", new Date(start).toISOString()).lt("occurred_at", new Date(start + DAY).toISOString()))),
  ]);
  const failed = profile.error ?? companies.error ?? leads.error;
  if (failed) throw failed;
  return {
    accountId, role: member.data.role, email: session.user.email ?? "",
    profile: profile.data as Profile, companies: companies.data as Company[], leads: leads.data as Lead[],
    stats: { visits: visits.count ?? 0, taps: taps.count ?? 0, contacts: contacts.count ?? 0, daily: daily.map((d) => d.count ?? 0) },
  };
}

type Store = { data?: Data; isNew: boolean; loading: boolean; error: string; refresh: () => Promise<void> };
const Context = createContext<Store>(null!);
export const useStore = () => useContext(Context);
/** For screens that only show once the data is there. */
export const useData = () => useStore().data!;

const CACHE = "veyloq.data";

export function DataProvider({ userId, children }: { userId: string; children: React.ReactNode }) {
  const [data, setData] = useState<Data>();
  const [isNew, setNew] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const turn = useRef(0);

  const refresh = useCallback(async () => {
    const mine = ++turn.current;
    try {
      const next = await fetchAll();
      if (mine !== turn.current) return;
      setError("");
      setNew(next === "new");
      if (next !== "new") {
        setData(next);
        await AsyncStorage.setItem(CACHE, JSON.stringify({ userId, data: next }));
      }
    } catch {
      if (mine === turn.current) setError("Could not reach VEYLOQ. Check your internet connection.");
    } finally {
      if (mine === turn.current) setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    // What was seen last time shows at once, so the card and QR code work without a signal.
    AsyncStorage.getItem(CACHE).then((saved) => {
      const kept = saved ? (JSON.parse(saved) as { userId: string; data: Data }) : undefined;
      if (kept?.userId === userId) setData((now) => now ?? kept.data);
    }).finally(refresh);
  }, [userId, refresh]);

  return <Context.Provider value={{ data, isNew, loading, error, refresh }}>{children}</Context.Provider>;
}

export const forget = () => AsyncStorage.removeItem(CACHE);

/** Turns a database reply into a thrown, readable error. */
export function check(result: { error: { message: string } | null }) {
  if (result.error) throw new Error(result.error.message);
}

// The same rules the website applies to these fields.
export function cleanPhone(value: string) {
  const v = value.trim();
  if (!v) return null;
  const digits = v.replace(/\D/g, "").length;
  if (!/^\+[\d\s()-]+$/.test(v) || digits < 8 || digits > 15) throw new Error("Start phone numbers with + and the country code, for example +91 98765 43210");
  return v;
}
export function cleanWeb(value: string) {
  const v = value.trim();
  if (!v) return null;
  const full = `https://${v.replace(/^https?:\/\//i, "")}`;
  if (!/^https:\/\/[^\s/]+\.[^\s/]+/.test(full)) throw new Error("Enter a web address such as company.com");
  return full;
}
export function cleanEmail(value: string) {
  const v = value.trim();
  if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw new Error("Enter a valid email address");
  return v || null;
}

/** Lets the person choose or take a picture, shrinks it and stores it. Returns false if they backed out. */
export async function changePicture(d: Data, page: Page, from: "camera" | "gallery") {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 1 };
  if (from === "camera" && !(await ImagePicker.requestCameraPermissionsAsync()).granted) throw new Error("Allow the camera to take a photo.");
  const picked = await (from === "camera" ? ImagePicker.launchCameraAsync(options) : ImagePicker.launchImageLibraryAsync(options));
  if (picked.canceled) return false;
  const asset = picked.assets[0];
  // PNG is kept for logos, which are often see-through.
  const png = asset.mimeType === "image/png" && page.kind === "company";
  const context = ImageManipulator.manipulate(asset.uri);
  if (Math.max(asset.width, asset.height) > 1200) context.resize(asset.width >= asset.height ? { width: 1200 } : { height: 1200 });
  const saved = await (await context.renderAsync()).saveAsync({ format: png ? SaveFormat.PNG : SaveFormat.JPEG, compress: 0.85 });
  const bytes = await new File(saved.uri).arrayBuffer();

  const folder = `${d.accountId}/${page.kind === "company" ? page.id : "profile"}`;
  const path = `${folder}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}.${png ? "png" : "jpg"}`;
  const sent = await supabase.storage.from("brand-assets").upload(path, bytes, { contentType: png ? "image/png" : "image/jpeg" });
  if (/row-level security/i.test(sent.error?.message ?? "")) throw new Error("Your storage is full. Remove some files first.");
  check(sent);
  const table = page.kind === "company" ? "businesses" : "profiles";
  const column = page.kind === "company" ? "logo_path" : "photo_path";
  const previous = page.kind === "company" ? d.companies.find((c) => c.id === page.id)?.logo_path : d.profile.photo_path;
  check(await supabase.from(table).update({ [column]: path }).eq("id", page.id).eq("account_id", d.accountId));
  if (previous) await supabase.storage.from("brand-assets").remove([previous]);
  return true;
}
