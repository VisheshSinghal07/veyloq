import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { HAS_SUPABASE } from "../env";
import { serverClient } from "../supabase/server";

/** Every admin page and action starts here. */
export const requireMember = cache(async () => {
  if (!HAS_SUPABASE) redirect("/admin/login");
  const supabase = await serverClient();
  // Checks the signature of the sign-in token here, without a trip to the auth server.
  const claims = (await supabase.auth.getClaims()).data?.claims;
  if (!claims) redirect("/admin/login");
  const user = { id: claims.sub, user_metadata: claims.user_metadata ?? {} };
  const { data } = await supabase
    .from("account_members").select("account_id, role").eq("user_id", user.id).limit(1).maybeSingle();
  if (!data) redirect("/admin/welcome");
  return { supabase, user, accountId: data.account_id as string, role: data.role as "owner" | "editor" };
});
