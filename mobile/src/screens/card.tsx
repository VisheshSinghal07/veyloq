import { LinearGradient } from "expo-linear-gradient";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, AppState, Easing, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import * as nfc from "../card";
import { SITE } from "../config";
import { pagesOf, useData, type Page } from "../data";
import { useNav } from "../nav";
import { color, font, type } from "../theme";
import { Avatar, Button, Diamond, failure, Icon, Overlay, Press, Reveal, spring, success, useCalm, useToast } from "../ui";

/** Rings spreading out from a card: the phone is listening. */
function Radar({ size = 250, active, children }: { size?: number; active?: boolean; children: React.ReactNode }) {
  const rings = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  const calm = useCalm();
  useEffect(() => {
    const time = active ? 1500 : 3000;
    rings.forEach((r) => r.setValue(0));
    if (calm) return;
    const loops = rings.map((r, i) => Animated.sequence([
      Animated.delay((i * time) / 3),
      Animated.loop(Animated.timing(r, { toValue: 1, duration: time, easing: Easing.out(Easing.quad), useNativeDriver: true })),
    ]));
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [active, rings, calm]);
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center", alignSelf: "center" }}>
      {rings.map((r, i) => (
        <Animated.View key={i} style={{ position: "absolute", width: size, height: size, borderRadius: size / 2, borderWidth: 1.5, borderColor: color.gold, opacity: r.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, active ? 0.8 : 0.35, 0] }), transform: [{ scale: r.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }) }] }} />
      ))}
      {children}
    </View>
  );
}

function MiniCard({ name }: { name: string }) {
  return (
    <View style={s.mini}>
      <LinearGradient colors={["#35301c", "#121210"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: 13 }]} />
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Icon name="nfc" size={20} tint={color.gold} />
        <Diamond size={18} />
      </View>
      <Text numberOfLines={1} style={s.miniName}>{name}</Text>
    </View>
  );
}

/** The tick that lands when the card has been written. */
function Done() {
  const pop = useRef(new Animated.Value(0)).current;
  const burst = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    spring(pop, 1, 14).start();
    Animated.timing(burst, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [pop, burst]);
  return (
    <View style={{ width: 200, height: 190, alignSelf: "center", alignItems: "center", justifyContent: "center" }}>
      {Array.from({ length: 14 }, (_, i) => {
        const angle = (i / 14) * Math.PI * 2;
        const far = i % 2 ? 96 : 74;
        return (
          <Animated.View key={i} style={{ position: "absolute", width: 8, height: 8, borderRadius: i % 3 ? 4 : 1, backgroundColor: i % 3 ? color.gold : color.pearl, opacity: burst.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }), transform: [{ translateX: burst.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(angle) * far] }) }, { translateY: burst.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(angle) * far] }) }, { rotate: "45deg" }] }} />
        );
      })}
      <Animated.View style={[s.tick, { transform: [{ scale: pop }] }]}>
        <Icon name="check" size={52} tint="#0b0a06" weight={3} />
      </Animated.View>
    </View>
  );
}

const GUIDE: [title: string, body: string][] = [
  ["Get a blank card", "Ask for NTAG213, NTAG215 or NTAG216 cards. Stickers and key tags of the same types work too. A metal card needs one made for metal."],
  ["Publish your page", "Open Pages, choose your profile or a company and switch it to Published. Visitors cannot see a draft."],
  ["Choose the page", "Come back to NFC card and tap the page this card should open."],
  ["Write the card", `Tap Write to card, then hold the card flat against ${Platform.OS === "ios" ? "the top of your iPhone" : "the back of your phone"} until you see the tick.`],
  ["Test it", "Close the app and touch the card to your phone. Your page should open. Try a second phone too."],
];
const ASKED: [q: string, a: string][] = [
  ["I changed my details. Write again?", "No. The card holds only your link, so changes show straight away. Your link is permanent."],
  ["Does the other person need this app?", "No. Most recent phones open the link by themselves. Android phones need NFC switched on."],
  ["Nothing happens when I tap", "Take off a thick or metal case, hold the card flat and move it slowly over the phone."],
  ["Can someone change my card?", "Someone holding it could rewrite it, because cards are not locked. Use Check a card now and then."],
];

/** The how-to, one step at a time, with the questions at the end. */
function Guide({ open, close }: { open: boolean; close: () => void }) {
  const [step, setStep] = useState(0);
  const slide = useRef(new Animated.Value(1)).current;
  useEffect(() => { if (open) setStep(0); }, [open]);
  const move = (to: number) => {
    slide.setValue(0);
    setStep(to);
    spring(slide, 1, 7).start();
  };
  const questions = step === GUIDE.length;
  return (
    <Overlay popup open={open} onClose={close}>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Text style={[type.kicker, { flex: 1 }]}>{questions ? "Good to know" : `Step ${step + 1} of ${GUIDE.length}`}</Text>
        <Press label="Close" onPress={close} style={s.close}><Icon name="close" size={16} /></Press>
      </View>
      <View style={{ flexDirection: "row", gap: 5 }}>
        {[...GUIDE, null].map((_, i) => <View key={i} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: i <= step ? color.gold : "#2c2b26" }} />)}
      </View>
      <Animated.View style={{ flexShrink: 1, opacity: slide, transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [46, 0] }) }] }}>
        {questions ? (
          <ScrollView style={{ maxHeight: 340 }} contentContainerStyle={{ gap: 14, paddingVertical: 6 }}>
            {ASKED.map(([q, a]) => (
              <View key={q} style={{ gap: 3 }}>
                <Text style={type.heading}>{q}</Text>
                <Text style={type.body}>{a}</Text>
              </View>
            ))}
          </ScrollView>
        ) : (
          <View style={{ gap: 10, minHeight: 190, paddingTop: 8 }}>
            <Text style={s.number}>0{step + 1}</Text>
            <Text style={type.title}>{GUIDE[step][0]}</Text>
            <Text style={type.body}>{GUIDE[step][1]}</Text>
          </View>
        )}
      </Animated.View>
      <View style={{ flexDirection: "row", gap: 10 }}>
        {step > 0 && <Button grow quiet title="Back" onPress={() => move(step - 1)} />}
        <Button grow title={questions ? "Got it" : "Next"} onPress={() => (questions ? close() : move(step + 1))} />
      </View>
    </Overlay>
  );
}

type Writing = { stage: "waiting" | "done" | "failed" | "found"; text: string; reading?: boolean };

export function CardWriter() {
  const d = useData();
  const nav = useNav();
  const toast = useToast();
  const pages = pagesOf(d);
  const [chosen, setChosen] = useState(nav.cardPage ?? pages[0].id);
  const [support, setSupport] = useState<nfc.Support | "checking">("checking");
  const [job, setJob] = useState<Writing>();
  const [guide, setGuide] = useState(false);
  const turn = useRef(0);
  const page = pages.find((p) => p.id === chosen) ?? pages[0];

  const look = useCallback(() => { nfc.support().then(setSupport).catch(() => setSupport("none")); }, []);
  useEffect(() => {
    look();
    // NFC may have been switched on in the phone's settings in the meantime.
    const sub = AppState.addEventListener("change", (state) => state === "active" && look());
    return () => { sub.remove(); turn.current++; nfc.cancel(); };
  }, [look]);

  async function run(reading: boolean, target: Page) {
    const mine = ++turn.current;
    setJob({ stage: "waiting", text: "", reading });
    try {
      if (reading) {
        const url = await nfc.read();
        if (mine === turn.current) { success(); setJob({ stage: "found", text: url, reading }); }
      } else {
        await nfc.write(target.url);
        if (mine === turn.current) { success(); setJob({ stage: "done", text: target.name, reading }); }
      }
    } catch (error) {
      if (mine !== turn.current) return;
      const why = nfc.explain(error);
      if (!why) return setJob(undefined);
      failure();
      setJob({ stage: "failed", text: why, reading });
    }
  }

  function start(reading: boolean) {
    if (support === "none") return toast("This phone has no NFC, so it cannot write cards.", true);
    if (support === "off") return nfc.openSettings();
    if (!reading && !page.live) return toast("Publish this page first, or the card will open nothing.", true);
    run(reading, page);
  }

  const close = () => { turn.current++; nfc.cancel(); setJob(undefined); };
  const owner = job?.stage === "found" ? pages.find((p) => p.url === job.text) : undefined;

  return (
    <>
      <Reveal>
        <Text style={type.kicker}>Tap to share</Text>
        <Text style={type.display}>Your NFC card.</Text>
        <Press label="How to connect your card" onPress={() => setGuide(true)} style={s.how}>
          <Icon name="help" size={17} tint={color.gold} />
          <Text style={s.howText}>How to connect your card</Text>
        </Press>
      </Reveal>

      <Reveal order={1}>
        <Radar><MiniCard name={page.name} /></Radar>
      </Reveal>

      <Reveal order={2} style={{ gap: 10 }}>
        <Text style={type.heading}>This card will open</Text>
        {pages.map((p) => {
          const on = p.id === page.id;
          return (
            <Press key={p.id} label={p.name} onPress={() => setChosen(p.id)} style={[s.choice, on && s.chosen]}>
              <Avatar uri={p.image} name={p.name} size={42} square={p.kind === "company"} />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={type.heading}>{p.name}</Text>
                <Text numberOfLines={1} style={type.small}>{p.live ? p.note : "Draft: publish it first"}</Text>
              </View>
              <View style={[s.radio, on && { borderColor: color.gold }]}>{on && <View style={s.dot} />}</View>
            </Press>
          );
        })}
      </Reveal>

      <Reveal order={3} style={{ gap: 10 }}>
        <Button title={support === "off" ? "Turn on NFC" : "Write to card"} icon="nfc" disabled={support === "checking"} onPress={() => start(false)} />
        <Button quiet title="Check what is on a card" icon="scan" disabled={support === "checking"} onPress={() => start(true)} />
        {support === "none" && <Text style={[type.small, { textAlign: "center", color: color.red }]}>This phone has no NFC, so it cannot write cards.</Text>}
        <Press label="Need an NFC card? Check our website" onPress={() => WebBrowser.openBrowserAsync(`${SITE}/#nfc`, { toolbarColor: color.ink })} style={s.shop}>
          <Text style={type.small}>Need an NFC card? <Text style={{ color: color.gold, fontFamily: font.bold }}>Check our website</Text></Text>
        </Press>
      </Reveal>

      <Overlay open={!!job} onClose={close}>
        {job?.stage === "waiting" && (
          <>
            <Radar active size={210}><MiniCard name={job.reading ? "Reading card" : page.name} /></Radar>
            <Text style={s.big}>Hold your card to the phone</Text>
            <Text style={[type.body, { textAlign: "center" }]}>{Platform.OS === "ios" ? "Near the top edge." : "Flat against the back."} Keep it still.</Text>
            <Button quiet title="Cancel" onPress={close} />
          </>
        )}
        {job?.stage === "done" && (
          <>
            <Done />
            <Text style={s.big}>Your card is ready</Text>
            <Text style={[type.body, { textAlign: "center" }]}>It now opens {job.text}. Tap it to any phone to try.</Text>
            <Button title="Done" onPress={close} />
          </>
        )}
        {job?.stage === "found" && (
          <>
            <Done />
            <Text style={s.big}>{job.text ? (owner ? `Opens ${owner.name}` : "This card opens") : "This card is blank"}</Text>
            <Text selectable style={[type.body, { textAlign: "center" }]}>{job.text || "Write a page to it."}</Text>
            <Button title="Done" onPress={close} />
          </>
        )}
        {job?.stage === "failed" && (
          <>
            <View style={[s.tick, { alignSelf: "center", backgroundColor: color.red }]}><Icon name="close" size={46} tint="#0b0a06" weight={3} /></View>
            <Text style={s.big}>Let's try that again</Text>
            <Text style={[type.body, { textAlign: "center" }]}>{job.text}</Text>
            <Button title="Try again" onPress={() => run(!!job.reading, page)} />
            <Button quiet title="Cancel" onPress={close} />
          </>
        )}
      </Overlay>

      <Guide open={guide} close={() => setGuide(false)} />
    </>
  );
}

const s = StyleSheet.create({
  how: { flexDirection: "row", alignItems: "center", gap: 7, paddingVertical: 10, alignSelf: "flex-start" },
  shop: { alignItems: "center", paddingVertical: 8 },
  howText: { color: color.gold, fontFamily: font.bold, fontSize: 14, textDecorationLine: "underline" },
  mini: { width: 150, height: 94, borderRadius: 13, padding: 12, justifyContent: "space-between", borderWidth: 1, borderColor: "rgba(212,175,55,0.6)", elevation: 12, transform: [{ rotate: "-8deg" }] },
  miniName: { color: color.pearl, fontFamily: font.bold, fontSize: 11 },
  choice: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 20, backgroundColor: color.panel, borderWidth: 1, borderColor: color.line },
  chosen: { borderColor: color.gold, backgroundColor: color.goldSoft },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: color.dim, alignItems: "center", justifyContent: "center" },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: color.gold },
  tick: { width: 104, height: 104, borderRadius: 52, backgroundColor: color.gold, alignItems: "center", justifyContent: "center" },
  big: { color: color.pearl, fontFamily: font.black, fontSize: 21, textAlign: "center" },
  close: { width: 34, height: 34, borderRadius: 12, backgroundColor: color.raised, alignItems: "center", justifyContent: "center" },
  number: { color: color.gold, fontFamily: font.black, fontSize: 56, letterSpacing: -2, opacity: 0.85 },
});
