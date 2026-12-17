// Where the app gets its data. These are the same public values the website sends to every browser;
// what a person can read or change is decided by the database's own rules.
export const SITE = process.env.EXPO_PUBLIC_SITE_URL ?? "https://veyloqinfo.vercel.app";
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "https://mzwqmbgtxpsyocqypxgl.supabase.co";
export const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? "sb_publishable_9NvwKS8b9mV2LUb1demqlw_qZE1COGQ";
