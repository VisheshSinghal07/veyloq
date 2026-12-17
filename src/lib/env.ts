export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** The sign-in cookie is only ever sent over HTTPS on the live site. */
export const COOKIE_OPTIONS = { secure: process.env.NODE_ENV === "production" };

/** Without a database the public site runs on the built-in sample content. */
export const HAS_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_KEY);

export const IS_SAMPLE_CONTENT = !HAS_SUPABASE || process.env.NEXT_PUBLIC_SAMPLE_CONTENT === "true";
