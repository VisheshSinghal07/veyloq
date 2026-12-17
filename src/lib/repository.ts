// The only place public pages read content from.
import "server-only";
import { cache } from "react";
import { DEMO_HANDLE, demoBusinesses, demoProfile, isDemo } from "./demo";
import { HAS_SUPABASE } from "./env";
import { toBusiness, toProfile, type BusinessRow, type ProfileRow } from "./mapping";
import { businesses as samples, profile as sampleProfile } from "./sample-content";
import { publicClient } from "./supabase/public";
import { DEFAULT_THEME, parseTheme, type Theme } from "./theme";
import type { Business, Profile } from "./types";

// Visitors cannot read the tables. Each function needs the exact number or id, so nothing can be listed.
async function ask<T>(fn: string, args: Record<string, string>): Promise<T | null> {
  const { data, error } = await publicClient().rpc(fn, args, { get: true });
  if (error) throw new Error(`Could not load the page: ${error.message}`);
  return data as T | null;
}

const loadProfileRow = cache((handle: string) => ask<ProfileRow>("public_profile", { target_handle: handle }));

export async function getProfile(handle: string): Promise<Profile | null> {
  if (isDemo(handle)) return handle === DEMO_HANDLE ? demoProfile : null;
  if (!HAS_SUPABASE) return handle === sampleProfile.handle ? sampleProfile : null;
  const row = await loadProfileRow(handle);
  return row?.handle ? toProfile(row) : null;
}

export const getTheme = cache(async (accountId?: string): Promise<Theme> => {
  if (!HAS_SUPABASE || !accountId) return DEFAULT_THEME;
  const { data, error } = await publicClient().rpc("public_theme", { target_account: accountId }, { get: true });
  // A theme is decoration: if it cannot be read, show the page in the default one.
  if (error) console.error("Could not load the theme:", error.message);
  return parseTheme(data);
});

export async function getPortfolioTheme(handle: string): Promise<Theme> {
  return getTheme(HAS_SUPABASE && !isDemo(handle) ? (await loadProfileRow(handle))?.account_id : undefined);
}

const listedSamples = () => samples.filter((b) => b.status === "published");

/** Companies listed on one owner's portfolio. */
export async function getFeaturedBusinesses(handle: string): Promise<Business[]> {
  if (isDemo(handle)) return demoBusinesses;
  if (!HAS_SUPABASE) return listedSamples().filter((b) => b.showOnMaster);
  const rows = await ask<BusinessRow[]>("public_featured", { target_handle: handle });
  return (rows ?? []).map((row) => toBusiness(row));
}

export const getBusiness = cache(async (slug: string): Promise<Business | undefined> => {
  if (isDemo(slug)) return demoBusinesses.find((b) => b.slug === slug);
  if (!HAS_SUPABASE) return listedSamples().find((b) => b.slug === slug);
  const row = await ask<BusinessRow>("public_company", { target_slug: slug });
  return row?.slug ? toBusiness(row) : undefined;
});
