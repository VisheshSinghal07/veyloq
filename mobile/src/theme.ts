import { StyleSheet } from "react-native";

export const color = {
  ink: "#050505", panel: "#101010", raised: "#181816", line: "rgba(255,255,255,0.09)",
  gold: "#d4af37", goldSoft: "rgba(212,175,55,0.14)", pearl: "#f6f4ee", silver: "#a5a29a", dim: "#6d6b65",
  green: "#5ac98a", red: "#ff7b72",
};

export const font = { body: "Archivo_500Medium", bold: "Archivo_700Bold", black: "Archivo_900Black" };

export const type = StyleSheet.create({
  kicker: { color: color.gold, fontFamily: font.bold, fontSize: 11, letterSpacing: 3, textTransform: "uppercase" },
  display: { color: color.pearl, fontFamily: font.black, fontSize: 32, letterSpacing: -1, lineHeight: 36 },
  title: { color: color.pearl, fontFamily: font.black, fontSize: 20, letterSpacing: -0.4 },
  heading: { color: color.pearl, fontFamily: font.bold, fontSize: 15 },
  body: { color: color.silver, fontFamily: font.body, fontSize: 14, lineHeight: 21 },
  small: { color: color.dim, fontFamily: font.body, fontSize: 12, lineHeight: 17 },
});
