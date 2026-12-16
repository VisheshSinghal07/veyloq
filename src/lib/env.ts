export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** Without a database the public site runs on the built-in sample content. */
export const HAS_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_KEY);

export const IS_SAMPLE_CONTENT = !HAS_SUPABASE || process.env.NEXT_PUBLIC_SAMPLE_CONTENT === "true";
