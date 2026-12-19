"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { COOKIE_OPTIONS, HAS_SUPABASE } from "../env";
import { SITE_URL } from "../site";
import { serverClient } from "../supabase/server";
import { requireMember } from "./auth";
import * as schema from "./schema";
import type { FormState } from "./schema";

// Server actions are public endpoints. Each one checks membership, validates its input
// and limits its query to the member's own account.

const fail = (message: string): FormState => ({ ok: false, message });
const done = (message: string): FormState => ({ ok: true, message });
const refresh = () => revalidatePath("/", "layout");
const uuid = z.uuid();

const friendly = (error: { message: string }) => `Could not save: ${error.message}`;

const json = (form: FormData, key: string): unknown => {
  try {
    return JSON.parse(String(form.get(key) ?? "[]"));
  } catch {
    return null;
  }
};

/** Confirms the company belongs to the signed-in member's account. */
async function emptyFolder(supabase: Awaited<ReturnType<typeof requireMember>>["supabase"], bucket: string, folder: string) {
  const { data } = await supabase.storage.from(bucket).list(folder, { limit: 1000 });
  const files: string[] = [];
  for (const entry of data ?? []) {
    // Folders are listed without an id.
    if (entry.id) files.push(`${folder}/${entry.name}`);
    else await emptyFolder(supabase, bucket, `${folder}/${entry.name}`);
  }
  if (files.length) await supabase.storage.from(bucket).remove(files);
}

async function ownCompany(id: string) {
  const member = await requireMember();
  const { data } = await member.supabase
    .from("businesses").select("id, logo_path, banner_path").eq("id", uuid.parse(id)).eq("account_id", member.accountId).maybeSingle();
  if (!data) throw new Error("Company not found");
  return { ...member, company: data };
}

export async function signIn(_state: FormState, form: FormData): Promise<FormState> {
  if (!HAS_SUPABASE) return fail("No database is connected yet.");
  const supabase = await serverClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(form.get("email") ?? "").trim(),
    password: String(form.get("password") ?? ""),
  });
  // One message for every failure, so the form does not reveal which emails exist.
  if (error) return fail("The email or password is not correct.");
  redirect("/admin");
}

// Where sign-in links lead back to. Supabase only follows allow-listed addresses.
async function returnAddress() {
  const host = (await headers()).get("host") ?? "";
  const origin = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ? `http://${host}` : SITE_URL;
  return `${origin}/auth/confirm`;
}

/** Sends the person to Google. They come back to /auth/confirm, and a new one is asked for their name. */
export async function signInWithGoogle() {
  if (!HAS_SUPABASE) redirect("/admin/login");
  const supabase = await serverClient();
  const { data, error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: await returnAddress() } });
  redirect(error || !data.url ? "/admin/login?notice=google" : data.url);
}

export async function register(_state: FormState, form: FormData): Promise<FormState> {
  if (!HAS_SUPABASE) return fail("No database is connected yet.");
  const input = schema.credentials.safeParse({ email: String(form.get("email") ?? "").trim(), password: String(form.get("password") ?? "") });
  if (!input.success) return fail(schema.problems(input.error));
  if (form.get("confirm") !== input.data.password) return fail("The two passwords do not match.");

  const supabase = await serverClient();
  const { data, error } = await supabase.auth.signUp({ ...input.data, options: { emailRedirectTo: await returnAddress() } });
  if (error) {
    // The real reason goes to the server log; the person sees what they can act on.
    console.error("Register failed:", error.status, error.code, error.message);
    if (error.status === 429 || error.code === "over_email_send_rate_limit") return fail("Too many attempts. Wait a while and try again.");
    if (error.code === "weak_password") return fail("Choose a stronger password.");
    if (error.code === "user_already_exists" || error.code === "email_exists") return fail("This email already has an account. Sign in instead.");
    if (error.code === "email_address_invalid" || error.code === "validation_failed") return fail("That email address does not look right. Check it and try again.");
    return fail("We could not finish registering just now. Nothing was created, so please try again in a few minutes.");
  }
  if (data.session) redirect("/admin/welcome");
  return done("Check your email for a confirmation link, then sign in.");
}

export async function createAccount(_state: FormState, form: FormData): Promise<FormState> {
  const supabase = await serverClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");
  const input = schema.newAccount.safeParse(Object.fromEntries(form));
  if (!input.success) return fail(schema.problems(input.error));
  const { error } = await supabase.rpc("create_my_account", { display_name: input.data.full_name });
  if (error) return fail("Could not create the account. Try again.");
  redirect("/admin/profile");
}

export async function signOut() {
  const supabase = await serverClient();
  await supabase.auth.signOut();
  // Expire every sign-in cookie ourselves too, so nothing can sign the person straight back in.
  const store = await cookies();
  for (const { name } of store.getAll()) {
    if (name.startsWith("sb-")) store.set(name, "", { path: "/", maxAge: 0, secure: COOKIE_OPTIONS.secure });
  }
  redirect("/admin/login");
}

export async function createCompany(_state: FormState, form: FormData): Promise<FormState> {
  const { supabase, accountId } = await requireMember();
  const input = schema.newCompany.safeParse(Object.fromEntries(form));
  if (!input.success) return fail(schema.problems(input.error));
  const { data, error } = await supabase
    .from("businesses").insert({ ...input.data, account_id: accountId, sort_order: 100 }).select("id").single();
  if (error) return fail(friendly(error));
  refresh();
  redirect(`/admin/companies/${data.id}`);
}

export async function saveCompany(id: string, _state: FormState, form: FormData): Promise<FormState> {
  const { supabase, accountId } = await ownCompany(id);
  const fields = schema.company.safeParse(Object.fromEntries(form));
  if (!fields.success) return fail(schema.problems(fields.error));
  const offerings = schema.offerings.safeParse(json(form, "offerings"));
  if (!offerings.success) return fail("Each product or service needs a name.");
  const links = schema.links.safeParse(schema.PLATFORMS.map((platform) => ({ platform, url: String(form.get(`link_${platform}`) ?? "") })));
  if (!links.success) return fail("Check the social media addresses.");
  const numbers = schema.extraNumbers.safeParse(json(form, "extra_numbers"));
  if (!numbers.success) return fail("Each extra number must start with + and the country code.");

  const { error } = await supabase
    .from("businesses")
    .update({ ...fields.data, extra_numbers: numbers.data, show_on_master_profile: form.get("show_on_master_profile") === "on", updated_at: new Date().toISOString() })
    .eq("id", id).eq("account_id", accountId);
  if (error) return fail(friendly(error));

  const own = `${accountId}/${id}/`;
  const items = offerings.data.map((o) => ({ ...o, image_path: o.image_path.startsWith(own) && !o.image_path.includes("..") ? o.image_path : null }));
  const { data: before } = await supabase.from("business_offerings").select("image_path").eq("business_id", id);

  // New rows go in before old rows come out, so a failure never leaves the list empty.
  const lists = [
    ["business_links", links.data.filter((l) => l.url)],
    ["business_offerings", items],
  ] as const;
  for (const [table, rows] of lists) {
    const { data: old } = await supabase.from(table).select("id").eq("business_id", id);
    if (rows.length) {
      const { error } = await supabase.from(table).insert(rows.map((row, i) => ({ ...row, business_id: id, sort_order: i })));
      if (error) return fail(friendly(error));
    }
    if (old?.length) await supabase.from(table).delete().in("id", old.map((r) => r.id));
  }
  const unused = (before ?? []).map((o) => o.image_path as string | null).filter((p): p is string => !!p && !items.some((o) => o.image_path === p));
  if (unused.length) await supabase.storage.from("brand-assets").remove(unused);

  refresh();
  return done("Saved.");
}

export async function setCompanyStatus(id: string, status: "draft" | "published" | "archived") {
  const { supabase, accountId } = await ownCompany(id);
  z.enum(["draft", "published", "archived"]).parse(status);
  const { error } = await supabase.from("businesses").update({ status }).eq("id", id).eq("account_id", accountId);
  if (error) throw new Error(error.message);
  refresh();
}

export async function deleteCompany(id: string) {
  const { supabase, accountId, role } = await ownCompany(id);
  if (role !== "owner") throw new Error("Only an owner can delete a company");
  const { error } = await supabase.from("businesses").delete().eq("id", id).eq("account_id", accountId);
  if (error) throw new Error(error.message);
  for (const bucket of ["brand-assets", "documents"]) await emptyFolder(supabase, bucket, `${accountId}/${id}`);
  refresh();
  redirect("/admin/companies");
}

const imageKind = z.enum(["logo", "banner", "photo", "member", "group_logo"]);

/** Records an uploaded logo, banner or portrait, or clears it when path is null. */
export async function setImage(kind: "logo" | "banner" | "photo" | "member" | "group_logo", id: string, path: string | null): Promise<FormState> {
  imageKind.parse(kind);
  const { supabase, accountId } = await requireMember();
  if (path !== null && (!path.startsWith(`${accountId}/`) || path.includes(".."))) return fail("That file is not in your account.");
  const table = kind === "photo" || kind === "group_logo" ? "profiles" : kind === "member" ? "team_members" : "businesses";
  const column = kind === "member" ? "photo_path" : `${kind}_path`;
  const { data: row } = await supabase.from(table).select(column).eq("id", uuid.parse(id)).eq("account_id", accountId).maybeSingle();
  if (!row) return fail("Not found.");
  const previous = (row as unknown as Record<string, string | null>)[column];
  const { error } = await supabase.from(table).update({ [column]: path }).eq("id", id).eq("account_id", accountId);
  if (error) return fail(friendly(error));
  if (previous && previous !== path) await supabase.storage.from("brand-assets").remove([previous]);
  refresh();
  return done(path ? "Image updated." : "Image removed.");
}

export async function addGalleryPhoto(businessId: string, path: string): Promise<FormState> {
  const { supabase, accountId } = await ownCompany(businessId);
  if (!path.startsWith(`${accountId}/${businessId}/`) || path.includes("..")) return fail("That file is not in your account.");
  const { data } = await supabase.from("businesses").select("gallery").eq("id", businessId).single();
  const gallery = (data?.gallery ?? []) as { path: string }[];
  if (gallery.length >= 24) return fail("The gallery holds up to 24 photos.");
  const { error } = await supabase.from("businesses").update({ gallery: [...gallery, { path }] }).eq("id", businessId).eq("account_id", accountId);
  if (error) return fail(friendly(error));
  refresh();
  return done("Photo added.");
}

export async function removeGalleryPhoto(businessId: string, path: string): Promise<FormState> {
  const { supabase, accountId } = await ownCompany(businessId);
  const { data } = await supabase.from("businesses").select("gallery").eq("id", businessId).single();
  const gallery = (data?.gallery ?? []) as { path: string }[];
  if (!gallery.some((g) => g.path === path)) return fail("Not found.");
  const { error } = await supabase.from("businesses").update({ gallery: gallery.filter((g) => g.path !== path) }).eq("id", businessId).eq("account_id", accountId);
  if (error) return fail(friendly(error));
  await supabase.storage.from("brand-assets").remove([path]);
  refresh();
  return done("Photo removed.");
}

export async function addDocument(businessId: string, input: unknown): Promise<FormState> {
  const { supabase, accountId } = await ownCompany(businessId);
  const doc = schema.document.safeParse(input);
  if (!doc.success) return fail(schema.problems(doc.error));
  if (!doc.data.path.startsWith(`${accountId}/`) || doc.data.path.includes("..")) return fail("That file is not in your account.");
  const { error } = await supabase.from("business_documents").insert({
    business_id: businessId, document_name: doc.data.name, document_type: doc.data.type,
    file_path: doc.data.path, file_size: doc.data.size, is_public: true,
  });
  if (error) return fail(friendly(error));
  refresh();
  return done("Document added.");
}

export async function setDocumentVisibility(businessId: string, documentId: string, isPublic: boolean) {
  const { supabase } = await ownCompany(businessId);
  await supabase.from("business_documents").update({ is_public: isPublic }).eq("id", uuid.parse(documentId)).eq("business_id", businessId);
  refresh();
}

export async function deleteDocument(businessId: string, documentId: string) {
  const { supabase } = await ownCompany(businessId);
  const { data } = await supabase
    .from("business_documents").delete().eq("id", uuid.parse(documentId)).eq("business_id", businessId).select("file_path").maybeSingle();
  if (data) await supabase.storage.from("documents").remove([data.file_path]);
  refresh();
}

/** Removes the signed-in person, and with them any account that only they own. */
export async function deleteMyAccount(_state: FormState, form: FormData): Promise<FormState> {
  const { supabase, accountId, role } = await requireMember();
  if (String(form.get("confirm") ?? "").trim() !== "DELETE") return fail("Type DELETE in capital letters to confirm.");
  if (role === "owner") {
    // Files first: once the account is gone, nobody is allowed to remove them.
    for (const bucket of ["brand-assets", "documents"]) await emptyFolder(supabase, bucket, accountId);
  }
  const { error } = await supabase.rpc("delete_my_account");
  if (error) return fail("Could not delete the account. Try again.");
  await supabase.auth.signOut({ scope: "local" });
  refresh();
  redirect("/");
}

export async function saveTheme(_state: FormState, form: FormData): Promise<FormState> {
  const { supabase, accountId } = await requireMember();
  const fields = schema.theme.safeParse(Object.fromEntries(form));
  if (!fields.success) return fail(schema.problems(fields.error));
  const { error } = await supabase
    .from("site_themes")
    .upsert({ account_id: accountId, ...fields.data, intro: form.get("intro") === "on", updated_at: new Date().toISOString() });
  if (error) return fail(friendly(error));
  refresh();
  return done("Saved. Your public pages now use this look.");
}

/** Remembers that this person has seen or skipped the tutorial. */
export async function finishTour() {
  const { supabase } = await requireMember();
  await supabase.auth.updateUser({ data: { tour_done: true } });
  // Puts the new value into the sign-in token, which pages read.
  await supabase.auth.refreshSession();
}

export async function saveProfile(_state: FormState, form: FormData): Promise<FormState> {
  const { supabase, accountId } = await requireMember();
  const fields = schema.profile.safeParse(Object.fromEntries(form));
  if (!fields.success) return fail(schema.problems(fields.error));
  const achievements = schema.achievements.safeParse(json(form, "achievements"));
  if (!achievements.success) return fail("Each achievement needs both a number and a label, up to three.");
  const numbers = schema.extraNumbers.safeParse(json(form, "extra_numbers"));
  if (!numbers.success) return fail("Each extra number must start with + and the country code.");
  const { error } = await supabase
    .from("profiles")
    .update({
      ...fields.data,
      extra_numbers: numbers.data,
      achievements: achievements.data,
      status: form.get("published") === "on" ? "published" : "draft",
      updated_at: new Date().toISOString(),
    })
    .eq("account_id", accountId);
  if (error) return fail(friendly(error));
  refresh();
  return done("Saved.");
}
