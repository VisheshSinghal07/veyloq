import { signInWithGoogle } from "@/lib/admin/actions";
import { HAS_SUPABASE, SUPABASE_KEY, SUPABASE_URL } from "@/lib/env";

/** Asks the sign-in service whether Google is switched on, so the button never leads nowhere. */
async function googleEnabled() {
  if (!HAS_SUPABASE) return false;
  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY }, next: { revalidate: 60 } });
    return response.ok && (await response.json()).external?.google === true;
  } catch {
    return false;
  }
}

export async function GoogleButton() {
  if (!(await googleEnabled())) return null;
  return (
    <form action={signInWithGoogle} className="mb-5 grid gap-5">
      <button className="lp-btn !justify-center !gap-3">
        <svg viewBox="0 0 48 48" className="size-4" aria-hidden>
          <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.6 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.6 17.7 9.5 24 9.5z" />
          <path fill="#4285F4" d="M47 24.5c0-1.6-.1-3.2-.4-4.7H24v9h12.9c-.6 3-2.3 5.5-4.800 7.200l7.6 5.9c4.400-4.1 7.300-10.100 7.300-17.400z" />
          <path fill="#FBBC05" d="M10.4 28.700c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6.1C1 16.5 0 20.1 0 24s1 7.500 2.600 10.800l7.800-6.1z" />
          <path fill="#34A853" d="M24 48c6.2 0 11.5-2 15.300-5.600l-7.600-5.900c-2.1 1.400-4.800 2.300-7.700 2.300-6.300 0-11.7-4.1-13.600-9.800l-7.8 6.1C6.5 42.6 14.6 48 24 48z" />
        </svg>
        Continue with Google
      </button>
      <p className="flex items-center gap-3 text-xs text-[#9a9ea8]"><span className="h-px flex-1 bg-white/10" />or use email<span className="h-px flex-1 bg-white/10" /></p>
    </form>
  );
}
