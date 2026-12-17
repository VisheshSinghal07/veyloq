import AsyncStorage from "@react-native-async-storage/async-storage";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { color, ui, type PageLink } from "./src/common";
import { Dashboard } from "./src/dashboard";
import { HowTo } from "./src/how-to";
import { NfcCard } from "./src/nfc";

const TABS = ["Dashboard", "NFC card", "How to"] as const;
type Tab = (typeof TABS)[number];

export default function App() {
  const [tab, setTab] = useState<Tab>("Dashboard");
  const [links, setLinks] = useState<PageLink[]>([]);

  useEffect(() => {
    AsyncStorage.getItem("pages").then((saved) => saved && setLinks(JSON.parse(saved))).catch(() => {});
  }, []);
  const keep = useCallback((next: PageLink[]) => {
    setLinks(next);
    void AsyncStorage.setItem("pages", JSON.stringify(next));
  }, []);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={ui.screen}>
        <StatusBar style="light" />
        {/* The dashboard stays loaded, so switching tabs does not lose your place. */}
        <View style={{ flex: 1, display: tab === "Dashboard" ? "flex" : "none" }}>
          <Dashboard visible={tab === "Dashboard"} onLinks={keep} />
        </View>
        {tab === "NFC card" && <NfcCard links={links} onSignIn={() => setTab("Dashboard")} onHelp={() => setTab("How to")} />}
        {tab === "How to" && <HowTo />}
        <View accessibilityRole="tablist" style={{ flexDirection: "row", borderTopWidth: 1, borderColor: color.line }}>
          {TABS.map((name) => (
            <Pressable key={name} accessibilityRole="tab" accessibilityState={{ selected: tab === name }} onPress={() => setTab(name)}
              style={{ flex: 1, minHeight: 56, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: tab === name ? color.gold : color.silver, fontWeight: "700", fontSize: 13 }}>{name}</Text>
            </Pressable>
          ))}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
