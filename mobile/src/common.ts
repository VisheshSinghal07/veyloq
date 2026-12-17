import { StyleSheet } from "react-native";

export const SITE = process.env.EXPO_PUBLIC_SITE_URL ?? "https://veyloqinfo.vercel.app";

export const color = { ink: "#050505", panel: "#111110", line: "#2a2925", gold: "#d4af37", silver: "#a9a7a2", pearl: "#f6f4ee" };

/** A page the signed-in owner can put on a card. */
export type PageLink = { name: string; url: string; live: boolean };

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.ink },
  content: { padding: 20, gap: 14, paddingBottom: 40 },
  title: { color: color.pearl, fontSize: 28, fontWeight: "800" },
  heading: { color: color.pearl, fontSize: 17, fontWeight: "700" },
  text: { color: color.silver, fontSize: 14, lineHeight: 21 },
  panel: { backgroundColor: color.panel, borderColor: color.line, borderWidth: 1, borderRadius: 14, padding: 16, gap: 8 },
  chosen: { borderColor: color.gold },
  button: { minHeight: 52, borderRadius: 12, backgroundColor: color.gold, alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  buttonText: { color: color.ink, fontSize: 15, fontWeight: "800" },
  outline: { backgroundColor: "transparent", borderColor: color.line, borderWidth: 1 },
  outlineText: { color: color.pearl },
  off: { opacity: 0.45 },
});
