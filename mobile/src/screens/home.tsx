import { LinearGradient } from "expo-linear-gradient";
import { useContext, useEffect, useRef, useState } from "react";
import { Animated, Pressable, Share, StyleSheet, Text, View } from "react-native";
import { pagesOf, useData } from "../data";
import { useNav } from "../nav";
import { Qr } from "../qr";
import { color, font, type } from "../theme";
import { Avatar, Button, Diamond, Icon, Panel, Pill, Press, Reveal, spring, Still, tap, timing } from "../ui";

/** The person's own card. Tap it and it turns over to show the QR code. */
function FlipCard() {
  const d = useData();
  const page = pagesOf(d)[0];
  const [flipped, setFlipped] = useState(false);
  const turn = useRef(new Animated.Value(0)).current;
  const flip = () => { tap(); setFlipped(!flipped); spring(turn, flipped ? 0 : 1, 5).start(); };
  const face = (from: string, to: string) => ({ transform: [{ perspective: 1200 }, { rotateY: turn.interpolate({ inputRange: [0, 1], outputRange: [from, to] }) }] });
  return (
    <Pressable onPress={flip} accessibilityRole="button" accessibilityLabel={flipped ? "Show your card" : "Show your QR code"} style={{ height: 212 }}>
      <Animated.View style={[s.face, face("0deg", "180deg")]}>
        <LinearGradient colors={["#2c2818", "#131311", "#0b0b0a"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <View style={s.halo} />
        <View style={s.row}>
          <Avatar uri={page.image} name={d.profile.full_name} size={58} />
          <View style={{ flex: 1 }} />
          <Diamond size={26} />
        </View>
        <View style={{ gap: 3 }}>
          <Text numberOfLines={1} style={s.name}>{d.profile.full_name}</Text>
          <Text numberOfLines={1} style={type.body}>{d.profile.designation || d.profile.headline || "Add your designation"}</Text>
          <View style={[s.row, { marginTop: 10 }]}>
            <Pill text={page.live ? "Live" : "Draft"} tint={page.live ? color.green : color.silver} />
            <View style={{ flex: 1 }} />
            <Text style={s.hint}>TAP FOR QR</Text>
          </View>
        </View>
      </Animated.View>
      <Animated.View style={[s.face, s.back, face("180deg", "360deg")]}>
        <Qr url={page.url} size={158} />
        <Text style={s.scan}>SCAN TO OPEN MY PAGE</Text>
      </Animated.View>
    </Pressable>
  );
}

/** A number that counts up to its value. */
function Count({ to }: { to: number }) {
  const still = useContext(Still);
  const [shown, setShown] = useState(still ? to : 0);
  useEffect(() => {
    if (still) return setShown(to);
    const started = Date.now();
    const timer = setInterval(() => {
      const t = Math.min(1, (Date.now() - started) / 800);
      setShown(Math.round(to * (1 - (1 - t) ** 3)));
      if (t === 1) clearInterval(timer);
    }, 16);
    return () => clearInterval(timer);
  }, [to, still]);
  return <Text style={s.figure}>{shown}</Text>;
}

function Chart({ values }: { values: number[] }) {
  const still = useContext(Still);
  const grow = useRef(new Animated.Value(still ? 1 : 0)).current;
  useEffect(() => { if (!still) timing(grow, 1, 800, 250).start(); }, [grow, still]);
  const peak = Math.max(1, ...values);
  return (
    <View style={s.chart} accessibilityLabel={`Visits for the last 14 days: ${values.join(", ")}`}>
      {values.map((v, i) => (
        <View key={i} style={s.column}>
          <Animated.View style={{ height: Math.max(4, (84 * v) / peak), borderRadius: 4, backgroundColor: i === values.length - 1 ? color.gold : v ? "rgba(212,175,55,0.5)" : "#242420", transform: [{ scaleY: grow }], transformOrigin: "bottom" }} />
        </View>
      ))}
    </View>
  );
}

export function Home() {
  const d = useData();
  const nav = useNav();
  const page = pagesOf(d)[0];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const week = d.stats.daily.slice(-7).reduce((a, b) => a + b, 0);
  const steps = [
    { done: !!d.profile.photo_path, text: "Add your photograph", id: d.profile.id },
    { done: !!d.profile.designation, text: "Add your designation", id: d.profile.id },
    { done: !!(d.profile.phone || d.profile.whatsapp), text: "Add your phone or WhatsApp", id: d.profile.id },
    { done: page.live, text: "Publish your profile", id: d.profile.id },
    { done: d.companies.length > 0, text: "Add a company", id: "" },
  ];
  const next = steps.find((x) => !x.done);
  const done = steps.filter((x) => x.done).length;

  return (
    <>
      <Reveal>
        <Text style={type.kicker}>{greeting}</Text>
        <Text style={type.display}>{d.profile.full_name.split(" ")[0]}.</Text>
      </Reveal>
      <Reveal order={1}><FlipCard /></Reveal>
      <Reveal order={2} style={s.row}>
        <Button grow title="Share" icon="share" onPress={() => (page.live ? Share.share({ message: `${d.profile.full_name}\n${page.url}` }) : nav.open({ name: "page", id: page.id }))} />
        <Button grow quiet title="Write to card" icon="nfc" onPress={() => nav.go("card", { cardPage: page.id })} />
      </Reveal>

      {next && (
        <Reveal order={3}>
          <Press label={next.text} onPress={() => (next.id ? nav.open({ name: "edit", id: next.id }) : nav.go("pages"))} style={s.next}>
            <View style={{ flex: 1, gap: 8 }}>
              <Text style={type.heading}>{next.text}</Text>
              <View style={s.track}><View style={[s.fill, { width: `${(100 * done) / steps.length}%` }]} /></View>
              <Text style={type.small}>{done} of {steps.length} done</Text>
            </View>
            <Icon name="next" tint={color.gold} />
          </Press>
        </Reveal>
      )}

      <Reveal order={4} style={s.row}>
        {[["Visits", d.stats.visits], ["Taps", d.stats.taps], ["Contacts", d.stats.contacts]].map(([label, value]) => (
          <Panel key={label} style={s.stat}>
            <Count to={value as number} />
            <Text style={type.small}>{label}</Text>
          </Panel>
        ))}
      </Reveal>

      <Reveal order={5}>
        <Panel>
          <View style={s.row}>
            <Text style={[type.title, { flex: 1 }]}>Last 14 days</Text>
            <Text style={type.small}>{week} this week</Text>
          </View>
          <Chart values={d.stats.daily} />
        </Panel>
      </Reveal>

      <Reveal order={6}>
        <Panel>
          <View style={s.row}>
            <Text style={[type.title, { flex: 1 }]}>New contacts</Text>
            <Pressable onPress={() => nav.go("contacts")} hitSlop={12}><Text style={s.link}>See all</Text></Pressable>
          </View>
          {!d.leads.length && <Text style={type.body}>When a visitor shares their details, or you scan a card, they appear here.</Text>}
          {d.leads.slice(0, 3).map((lead) => (
            <View key={lead.id} style={s.row}>
              <Avatar name={lead.name} size={40} />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={type.heading}>{lead.name}</Text>
                <Text numberOfLines={1} style={type.small}>{lead.phone || lead.email}</Text>
              </View>
            </View>
          ))}
        </Panel>
      </Reveal>
    </>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  face: { position: "absolute", top: 0, left: 0, right: 0, height: 212, borderRadius: 26, padding: 22, overflow: "hidden", justifyContent: "space-between", borderWidth: 1, borderColor: "rgba(212,175,55,0.45)", backfaceVisibility: "hidden" },
  back: { backgroundColor: "#f6f4ee", alignItems: "center", justifyContent: "center", gap: 10, padding: 14 },
  halo: { position: "absolute", right: -70, top: -90, width: 220, height: 220, borderRadius: 110, backgroundColor: "rgba(212,175,55,0.09)" },
  name: { color: color.pearl, fontFamily: font.black, fontSize: 23, letterSpacing: -0.5 },
  hint: { color: color.dim, fontFamily: font.bold, fontSize: 10, letterSpacing: 1.8 },
  scan: { color: "#0b0a06", fontFamily: font.bold, fontSize: 10, letterSpacing: 2.2 },
  next: { flexDirection: "row", alignItems: "center", gap: 12, padding: 18, borderRadius: 22, backgroundColor: color.goldSoft, borderWidth: 1, borderColor: "rgba(212,175,55,0.35)" },
  track: { height: 5, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.1)", overflow: "hidden" },
  fill: { height: 5, borderRadius: 3, backgroundColor: color.gold },
  stat: { flex: 1, padding: 14, gap: 2 },
  figure: { color: color.pearl, fontFamily: font.black, fontSize: 28, letterSpacing: -1 },
  chart: { flexDirection: "row", alignItems: "flex-end", gap: 5, height: 88 },
  column: { flex: 1, justifyContent: "flex-end" },
  link: { color: color.gold, fontFamily: font.bold, fontSize: 13 },
});
