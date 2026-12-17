import { createBrowserClient } from "@supabase/ssr";
import { COOKIE_OPTIONS, SUPABASE_KEY, SUPABASE_URL } from "../env";

export const browserClient = () => createBrowserClient(SUPABASE_URL, SUPABASE_KEY, { cookieOptions: COOKIE_OPTIONS });
