import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, type Session } from "@supabase/supabase-js";
import { AppState } from "react-native";
import { SUPABASE_KEY, SUPABASE_URL } from "./config";

// The library's own default name, written out so that keptSession can read it.
const SESSION = `sb-${SUPABASE_URL.split("//")[1].split(/[.:/]/)[0]}-auth-token`;

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { storage: AsyncStorage, storageKey: SESSION, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
});

/** The saved sign-in. Without internet an old one cannot be renewed, but the person is still signed in. */
export async function keptSession(): Promise<Session | null> {
  try {
    return JSON.parse((await AsyncStorage.getItem(SESSION)) ?? "null");
  } catch {
    return null;
  }
}

// Keeps the sign-in fresh only while the app is open.
AppState.addEventListener("change", (state) => (state === "active" ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh()));

export const assetUrl = (path?: string | null) => (path ? `${SUPABASE_URL}/storage/v1/object/public/brand-assets/${path}` : undefined);
