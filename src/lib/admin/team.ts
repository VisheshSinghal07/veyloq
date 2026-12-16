"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireMember } from "./auth";
import * as schema from "./schema";
import type { FormState } from "./schema";

const uuid = z.uuid();
const fail = (message: string): FormState => ({ ok: false, message });
const refresh = () => revalidatePath("/", "layout");

export async function addTeamMember(businessId: string, _state: FormState, form: FormData): Promise<FormState> {
  const { supabase, accountId } = await requireMember();
  const fields = schema.member.safeParse(Object.fromEntries(form));
  if (!fields.success) return fail(schema.problems(fields.error));
  // The database also refuses a company that belongs to someone else.
  const { error } = await supabase.from("team_members").insert({ ...fields.data, account_id: accountId, business_id: uuid.parse(businessId) });
  if (error) return fail(error.message.includes("100 team members") ? error.message : "Could not add the team member.");
  refresh();
  return { ok: true, message: "Added. Open the card below to add a photo." };
}

export async function saveTeamMember(id: string, _state: FormState, form: FormData): Promise<FormState> {
  const { supabase, accountId } = await requireMember();
  const fields = schema.member.safeParse(Object.fromEntries(form));
  if (!fields.success) return fail(schema.problems(fields.error));
  const { error } = await supabase
    .from("team_members")
    .update({ ...fields.data, published: form.get("published") === "on", show_on_company: form.get("show_on_company") === "on" })
    .eq("id", uuid.parse(id)).eq("account_id", accountId);
  if (error) return fail("Could not save.");
  refresh();
  return { ok: true, message: "Saved." };
}

export async function newMemberLink(id: string) {
  const { supabase, accountId } = await requireMember();
  const number = String(randomInt(1_000_000_000, 10_000_000_000));
  const { error } = await supabase.from("team_members").update({ number }).eq("id", uuid.parse(id)).eq("account_id", accountId);
  if (error) throw new Error(error.message);
  refresh();
}

export async function deleteTeamMember(businessId: string, id: string) {
  const { supabase, accountId } = await requireMember();
  const { data, error } = await supabase
    .from("team_members").delete().eq("id", uuid.parse(id)).eq("account_id", accountId).select("photo_path").maybeSingle();
  if (error) throw new Error(error.message);
  if (data?.photo_path) await supabase.storage.from("brand-assets").remove([data.photo_path]);
  refresh();
  redirect(`/admin/companies/${uuid.parse(businessId)}`);
}
