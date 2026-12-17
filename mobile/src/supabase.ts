import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { AppState } from "react-native";
import { SUPABASE_KEY, SUPABASE_URL } from "./config";

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
});

// Keeps the sign-in fresh only while the app is open.
AppState.addEventListener("change", (state) => (state === "active" ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh()));

export const assetUrl = (path?: string | null) => (path ? `${SUPABASE_URL}/storage/v1/object/public/brand-assets/${path}` : undefined);
