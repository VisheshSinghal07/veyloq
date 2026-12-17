"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { pageNumber, PENDING_SAVE } from "../saved";
import { requireMember } from "./auth";
import type { FormState } from "./schema";

async function keep(number: string): Promise<FormState> {
  const { supabase } = await requireMember();
  const [{ data: profile }, { data: company }, { data: member }] = await Promise.all([
    supabase.rpc("public_profile", { target_handle: number }),
    supabase.rpc("public_company", { target_slug: number }),
    supabase.rpc("public_member", { target_number: number }),
  ]);
  const kind = profile?.handle ? "profile" : company?.slug ? "company" : member?.number ? "member" : undefined;
  if (!kind) return { ok: false, message: "No published page was found for that link." };
  const { error } = await supabase.from("saved_pages").insert({ number, kind });
  // Saving the same page twice is not a problem.
  if (error && error.code !== "23505") return { ok: false, message: `Could not save: ${error.message}` };
  (await cookies()).delete(PENDING_SAVE);
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Saved." };
}

export async function saveFromLink(_state: FormState, form: FormData): Promise<FormState> {
  const number = pageNumber(form.get("link"));
  return number ? keep(number) : { ok: false, message: "Paste the full link, ending in its 10-digit number." };
}

export async function savePending(number: string) {
  const valid = pageNumber(number);
  if (valid) await keep(valid);
  redirect("/admin/saved");
}

export async function dismissPending() {
  await requireMember();
  (await cookies()).delete(PENDING_SAVE);
  revalidatePath("/admin", "layout");
  redirect("/admin/saved");
}

export async function removeSaved(number: string) {
  const { supabase, user } = await requireMember();
  const { error } = await supabase.from("saved_pages").delete().eq("user_id", user.id).eq("number", number);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/saved");
}

export async function setLeadStatus(id: string, status: string) {
  const { supabase, accountId } = await requireMember();
  const { error } = await supabase.from("leads").update({ status }).eq("id", id).eq("account_id", accountId);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/saved");
}

export async function removeLead(id: string) {
  const { supabase, accountId } = await requireMember();
  const { error } = await supabase.from("leads").delete().eq("id", id).eq("account_id", accountId);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/saved");
}

export async function saveScannedContact(_state: FormState, form: FormData): Promise<FormState> {
  const { supabase, accountId } = await requireMember();
  const get = (name: string, max: number) => String(form.get(name) ?? "").trim().slice(0, max) || null;
  const [name, phone, email] = [get("name", 80), get("phone", 30), get("email", 200)];
  // The rest of the card is kept together in the note.
  const note = ["title", "company", "other_phones", "website", "address"].map((key) => get(key, 200)).filter(Boolean).join(" · ").slice(0, 500) || null;
  if (!name) return { ok: false, message: "Enter a name." };
  if (!phone && !email) return { ok: false, message: "Add a phone number or an email address." };
  const { error } = await supabase.from("leads").insert({ account_id: accountId, name, phone, email, note, source: "scan" });
  if (error) return { ok: false, message: "Could not save the contact." };
  revalidatePath("/admin/saved");
  return { ok: true, message: "Saved to your contacts below." };
}
