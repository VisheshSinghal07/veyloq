import { Archivo_500Medium, Archivo_700Bold, Archivo_900Black, useFonts } from "@expo-google-fonts/archivo";
import type { Session } from "@supabase/supabase-js";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Keyboard, Linking, RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { DataProvider, useStore } from "./src/data";
import { readLink, type Target } from "./src/link";
import { NavContext, type Nav, type Route, type Tab } from "./src/nav";
import { Account } from "./src/screens/account";
import { Auth, Onboarding } from "./src/screens/auth";
import { CardWriter } from "./src/screens/card";
import { Contacts } from "./src/screens/contacts";
import { Edit } from "./src/screens/edit";
import { Home } from "./src/screens/home";
import { PageDetail, Pages } from "./src/screens/pages";
import { Saved } from "./src/screens/saved";
import { ProfileView } from "./src/screens/view";
import { keptSession, supabase } from "./src/supabase";
import { color, font, type } from "./src/theme";
import { Button, Diamond, Icon, Press, spring, timing, ToastProvider, ConfirmProvider, useBack, useCalm, Still, type IconName } from "./src/ui";

export default function App() {
  const [fonts] = useFonts({ Archivo_500Medium, Archivo_700Bold, Archivo_900Black });
  const [session, setSession] = useState<Session | null>();
  const [intro, setIntro] = useState(true);
  // Pages opened from links, newest on top, so Back returns to the one before.
  const [viewing, setViewing] = useState<Target[]>([]);
  // Set while a visitor signs in so as to save the page they were looking at.
  const [signingIn, setSigningIn] = useState(false);
  const openPage = useCallback((target: Target) => setViewing((now) => [...now, target]), []);

  useEffect(() => {
    const open = (url?: string | null) => {
      const target = readLink(url);
      if (!target) return;
      setSigningIn(false);
      setViewing([target]);
    };
    Linking.getInitialURL().then(open);
    const sub = Linking.addEventListener("url", ({ url }) => open(url));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    // Signing out, or a sign-in the server has ended, removes the saved copy too.
    const settle = async (next: Session | null) => setSession(next ?? (await keptSession()));
    supabase.auth.getSession().then(({ data }) => settle(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => { settle(next); });
    return () => data.subscription.unsubscribe();
  }, []);

  const ready = fonts && session !== undefined;
  const top = viewing[viewing.length - 1];
  const hidden = signingIn && !session;
  // Back from that sign-in returns to the page instead of leaving the app.
  useBack(hidden && Boolean(top), useCallback(() => setSigningIn(false), []));
  return (
    <SafeAreaProvider style={{ backgroundColor: color.ink }}>
      <StatusBar style="light" />
      {ready && (
        <ToastProvider>
        <ConfirmProvider>
          {session ? (
            <DataProvider key={session.user.id} userId={session.user.id}>
              <Signed openPage={openPage} viewing={top} />
            </DataProvider>
          ) : (
            <Auth />
          )}
          {top && !hidden && (
            <ProfileView
              key={`${top.kind}-${top.number}`} target={top} signedIn={Boolean(session)} openPage={openPage}
              signIn={() => setSigningIn(true)} close={() => setViewing((now) => now.slice(0, -1))}
            />
          )}
        </ConfirmProvider>
        </ToastProvider>
      )}
      {intro && <Intro ready={ready} done={() => setIntro(false)} />}
    </SafeAreaProvider>
  );
}

/** The diamond draws itself in, then lifts away to show the app. */
function Intro({ ready, done }: { ready: boolean; done: () => void }) {
  const turn = useRef(new Animated.Value(0)).current;
  const leave = useRef(new Animated.Value(0)).current;
  const [drawn, setDrawn] = useState(false);
  const calm = useCalm();
  useEffect(() => { timing(turn, 1, 350).start(() => setDrawn(true)); }, [turn]);
  useEffect(() => { if (drawn && ready) timing(leave, 1, 220).start(done); }, [drawn, ready, leave, done]);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, s.intro, { opacity: leave.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }]}>
      <Animated.View style={{ opacity: turn, transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: [calm ? "0deg" : "-180deg", "0deg"] }) }, { scale: leave.interpolate({ inputRange: [0, 1], outputRange: [1, calm ? 1 : 3] }) }] }}>
        <Diamond size={86} />
      </Animated.View>
      <Animated.Text style={[s.word, { opacity: turn, transform: [{ translateY: turn.interpolate({ inputRange: [0, 1], outputRange: [calm ? 0 : 20, 0] }) }] }]}>
        VEYLOQ
      </Animated.Text>
    </Animated.View>
  );
}

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "pages", label: "Pages", icon: "pages" },
  { id: "card", label: "NFC card", icon: "nfc" },
  { id: "contacts", label: "Contacts", icon: "people" },
  { id: "account", label: "Account", icon: "person" },
];

function Signed({ openPage, viewing }: { openPage: (t: Target) => void; viewing?: Target }) {
  const { data, isNew, error, refresh } = useStore();
  const [tab, setTab] = useState<Tab>("home");
  const [stack, setStack] = useState<Route[]>([]);
  const [cardPage, setCardPage] = useState<string>();

  const back = useCallback(() => setStack((now) => now.slice(0, -1)), []);
  useBack(stack.length === 0 && tab !== "home", useCallback(() => setTab("home"), []));
  const nav = useMemo<Nav>(() => ({
    go: (next, extra) => { setCardPage(extra?.cardPage); setStack([]); setTab(next); },
    open: (route) => setStack((now) => [...now, route]),
    back,
    cardPage,
  }), [back, cardPage]);

  // Tabs already visited, so their entrances are not replayed.
  const seen = useRef(new Set<Tab>()).current;

  if (isNew) return <Onboarding done={refresh} />;
  if (!data) return <Waiting error={error} retry={refresh} />;

  return (
    <NavContext.Provider value={nav}>
      <View style={{ flex: 1 }}>
        <TabScreen key={tab} tab={tab} seen={seen} />
        <TabBar tab={tab} choose={(id) => nav.go(id)} />
        {stack.map((route, i) => (
          <Pushed key={`${route.name}-${route.id}-${i}`} top={i === stack.length - 1} back={back}>
            {(leave) =>
              route.name === "page" ? <PageDetail id={route.id} back={leave} />
              : route.name === "edit" ? <Edit id={route.id} back={leave} />
              : <Saved back={leave} openPage={openPage} changed={viewing} />}
          </Pushed>
        ))}
      </View>
    </NavContext.Provider>
  );
}

function Waiting({ error, retry }: { error: string; retry: () => void }) {
  const pulse = useRef(new Animated.Value(0)).current;
  const calm = useCalm();
  useEffect(() => {
    if (calm) return pulse.setValue(1);
    const loop = Animated.loop(Animated.sequence([timing(pulse, 1, 700), timing(pulse, 0, 700)]));
    loop.start();
    return () => loop.stop();
  }, [pulse, calm]);
  return (
    <View style={s.intro}>
      <Animated.View style={{ opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }) }}><Diamond size={64} /></Animated.View>
      {!!error && (
        <View style={{ gap: 14, padding: 30, alignSelf: "stretch" }}>
          <Text style={[type.body, { textAlign: "center" }]}>{error}</Text>
          <Button title="Try again" onPress={retry} />
          <Button quiet title="Sign out" onPress={() => supabase.auth.signOut({ scope: "local" })} />
        </View>
      )}
    </View>
  );
}

function TabScreen({ tab, seen }: { tab: Tab; seen: Set<Tab> }) {
  const insets = useSafeAreaInsets();
  const { refresh, error } = useStore();
  const [pulling, setPulling] = useState(false);
  const calm = useCalm();
  const [still] = useState(() => seen.has(tab));
  useEffect(() => { seen.add(tab); }, [seen, tab]);
  const v = useRef(new Animated.Value(still ? 1 : 0)).current;
  useEffect(() => { if (!still) timing(v, 1, 240).start(); }, [v, still]);
  const Screen = { home: Home, pages: Pages, card: CardWriter, contacts: Contacts, account: Account }[tab];
  return (
    <Still.Provider value={still}>
    <Animated.View style={{ flex: 1, opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [calm ? 0 : 12, 0] }) }] }}>
      <ScrollView
        keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 18, paddingHorizontal: 20, paddingBottom: 130 + insets.bottom, gap: 18 }}
        refreshControl={<RefreshControl refreshing={pulling} tintColor={color.gold} colors={[color.gold]} progressBackgroundColor={color.raised} progressViewOffset={insets.top}
          onRefresh={async () => { setPulling(true); await refresh(); setPulling(false); }} />}
      >
        {!!error && <Text style={[type.small, { color: color.red, textAlign: "center" }]}>{error} Showing what was last loaded.</Text>}
        <Screen />
      </ScrollView>
    </Animated.View>
    </Still.Provider>
  );
}

/** The bar floats; a gold marker slides to the chosen tab and the card button sits proud in the middle. */
function TabBar({ tab, choose }: { tab: Tab; choose: (t: Tab) => void }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const slot = (width - 28) / TABS.length;
  const at = useRef(new Animated.Value(0)).current;
  const index = TABS.findIndex((t) => t.id === tab);
  useEffect(() => { spring(at, index * slot, 7).start(); }, [at, index, slot]);
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const shown = Keyboard.addListener("keyboardDidShow", () => setTyping(true));
    const hidden = Keyboard.addListener("keyboardDidHide", () => setTyping(false));
    return () => { shown.remove(); hidden.remove(); };
  }, []);
  if (typing) return null;
  return (
    <View style={[s.bar, { bottom: Math.max(insets.bottom, 10) }]}>
      <Animated.View style={[s.marker, { width: slot, transform: [{ translateX: at }] }]}><View style={s.markerLine} /></Animated.View>
      {TABS.map((t) => {
        const on = t.id === tab;
        return (
          <Press key={t.id} grow label={t.label} onPress={() => choose(t.id)} style={s.tab}>
            {t.id === "card" ? (
              <View style={s.orbRing}>
                <LinearGradient colors={["#f3da86", "#d4af37", "#a98522"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.orb}>
                  <Icon name="nfc" size={28} tint="#0b0a06" weight={2.3} />
                </LinearGradient>
              </View>
            ) : (
              <Icon name={t.icon} tint={on ? color.gold : color.dim} weight={on ? 2.2 : 1.7} />
            )}
            <Text numberOfLines={1} style={[s.tabLabel, on && { color: color.gold }]}>{t.label}</Text>
          </Press>
        );
      })}
    </View>
  );
}

/** A screen that slides in over the tabs, and out again when you go back. */
function Pushed({ children, top, back }: { children: (back: () => void) => React.ReactNode; top: boolean; back: () => void }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const v = useRef(new Animated.Value(0)).current;
  const calm = useCalm();
  useEffect(() => { spring(v, 1, 0).start(); }, [v]);
  const leave = useCallback(() => timing(v, 0, 210).start(back), [v, back]);
  useBack(top, leave);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: color.ink, paddingTop: insets.top, opacity: calm ? v : 1, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [calm ? 0 : width, 0] }) }] }]}>
      {children(leave)}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  intro: { flex: 1, backgroundColor: color.ink, alignItems: "center", justifyContent: "center", gap: 22 },
  word: { color: color.pearl, fontFamily: font.black, fontSize: 22, letterSpacing: 10, paddingLeft: 10 },
  bar: { position: "absolute", left: 14, right: 14, height: 70, flexDirection: "row", backgroundColor: "#141412", borderRadius: 26, borderWidth: 1, borderColor: color.line, elevation: 16 },
  marker: { position: "absolute", top: -1, left: -1, alignItems: "center" },
  markerLine: { width: 26, height: 3, borderRadius: 2, backgroundColor: color.gold },
  tab: { height: 68, alignItems: "center", justifyContent: "flex-end", gap: 5, paddingBottom: 11 },
  tabLabel: { color: color.dim, fontFamily: font.bold, fontSize: 10 },
  orbRing: { position: "absolute", top: -24, padding: 5, borderRadius: 40, backgroundColor: color.ink },
  orb: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
});
