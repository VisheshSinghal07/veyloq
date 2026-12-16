import Link from "next/link";
import { redirect } from "next/navigation";
import { WelcomeForm } from "@/components/admin/welcome-form";
import { AuthScreen } from "@/components/landing/auth-screen";
import { signOut } from "@/lib/admin/actions";
import { HAS_SUPABASE } from "@/lib/env";
import { serverClient } from "@/lib/supabase/server";

export default async function Welcome() {
  if (!HAS_SUPABASE) redirect("/admin/login");
  const supabase = await serverClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");
  const { data } = await supabase.from("account_members").select("account_id").eq("user_id", user.id).limit(1).maybeSingle();
  if (data) redirect("/admin");
  return (
    <AuthScreen words={["One", "last", "step"]} note="Tell us your name. Your page gets its own private link, and you can change your name later.">
      <WelcomeForm name={String(user.user_metadata.full_name ?? "").slice(0, 80)} />
      <p className="mt-4 text-xs text-[#9a9ea8]">By continuing you agree to the <Link href="/terms" className="underline">terms</Link> and <Link href="/privacy" className="underline">privacy notice</Link>.</p>
      <form action={signOut} className="mt-4"><button className="text-sm text-[#9a9ea8] underline">Sign out</button></form>
    </AuthScreen>
  );
}
