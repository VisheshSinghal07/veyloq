// Someone's page, as a visitor sees it, inside the app.
import { startActivityAsync } from "expo-intent-launcher";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useState } from "react";
import { Linking, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { pageUrl, type Target } from "../link";
import { count, isSaved, loadCard, setSaved, shareText, type Card } from "../public";
import { color, type } from "../theme";
import { Avatar, Button, Diamond, Icon, Panel, Press, Reveal, Spinner, useBack, useToast, type IconName } from "../ui";

type Props = { target: Target; close: () => void; signedIn: boolean; signIn: () => void; openPage: (t: Target) => void };

export function ProfileView({ target, close, signedIn, signIn, openPage }: Props) {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [state, setState] = useState<{ card: Card | null; old: boolean } | { error: string }>();
  const [saved, setKept] = useState(false);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useBack(true, close);

  useEffect(() => {
    let current = true;
    setState(undefined);
    loadCard(target).then(
      (result) => {
        if (!current) return;
        setState(result);
        if (result.card && !result.old) count(target, "view");
      },
      (error: Error) => current && setState({ error: error.message }),
    );
    return () => { current = false; };
  }, [target, attempt]);

  useEffect(() => { if (signedIn) isSaved(target.number).then(setKept, () => {}); }, [target, signedIn]);

  const card = state && "card" in state ? state.card : undefined;
  const web = () => WebBrowser.openBrowserAsync(`${pageUrl(target)}?app=1`, { toolbarColor: color.ink });

  async function keep() {
    if (!signedIn) return signIn();
    setBusy(true);
    try {
      await setSaved(target, !saved);
      setKept(!saved);
      toast(saved ? "Removed from your saved pages." : "Saved. Find it under Account, Saved pages.");
    } catch (error) {
      toast((error as Error).message, true);
    }
    setBusy(false);
  }

  async function addToPhone(c: Card) {
    count(target, "vcard");
    try {
      await startActivityAsync("android.intent.action.INSERT", {
        type: "vnd.android.cursor.dir/contact",
        extra: { name: c.name, phone: c.phone ?? c.whatsapp ?? "", email: c.email ?? "", company: c.company ?? "", job_title: c.title ?? "" },
      });
    } catch {
      toast("No contacts app on this phone.", true);
    }
  }

  const reach = (kind: "call" | "whatsapp" | "email" | "website", url: string) => {
    count(target, kind);
    Linking.openURL(url).catch(() => toast("No app on this phone can do that.", true));
  };

  const actions = (c: Card): [IconName, string, () => void][] => [
    ...(c.phone ? [["phone", "Call", () => reach("call", `tel:${c.phone!.replace(/[^\d+]/g, "")}`)] as [IconName, string, () => void]] : []),
    ...(c.whatsapp ? [["chat", "WhatsApp", () => reach("whatsapp", `https://wa.me/${c.whatsapp!.replace(/\D/g, "")}`)] as [IconName, string, () => void]] : []),
    ...(c.email ? [["mail", "Email", () => reach("email", `mailto:${encodeURIComponent(c.email!).replace(/%40/g, "@")}`)] as [IconName, string, () => void]] : []),
    ...(c.website ? [["globe", "Website", () => reach("website", /^https?:/i.test(c.website!) ? c.website! : `https://${c.website}`)] as [IconName, string, () => void]] : []),
  ];

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: color.ink }]}>
      <View style={[s.top, { paddingTop: insets.top + 10 }]}>
        <Press label="Close" onPress={close} style={s.round}><Icon name="back" /></Press>
        <Diamond size={18} />
        <Press label="Share" onPress={() => card && (count(target, "share"), Share.share({ message: shareText(card) }))} style={s.round}><Icon name="share" size={20} /></Press>
      </View>

      {!card ? (
        <View style={s.middle}>
          {!state ? <Spinner size={34} /> : (
            <>
              <Text style={[type.body, { textAlign: "center" }]}>{"error" in state ? state.error : "This page is not available in the app."}</Text>
              {"error" in state && <Button title="Try again" onPress={() => setAttempt((n) => n + 1)} />}
              <Button quiet title="Open in browser" icon="globe" onPress={web} />
            </>
          )}
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: insets.bottom + 30 }}>
          {state && "old" in state && state.old && <Text style={[type.small, { textAlign: "center", color: color.gold }]}>No connection. This is the copy from last time.</Text>}
          <Reveal style={{ alignItems: "center", gap: 8 }}>
            <View style={s.halo}><Avatar uri={card.image} name={card.name} size={124} square={card.square} /></View>
            <Text style={[type.display, { textAlign: "center", marginTop: 6 }]}>{card.name}</Text>
            {!!card.detail && <Text style={[type.kicker, { textAlign: "center" }]}>{card.detail}</Text>}
          </Reveal>

          <Reveal order={1} style={{ gap: 10 }}>
            <Button title={saved ? "Saved" : signedIn ? "Save to VEYLOQ" : "Sign in to save"} icon={saved ? "check" : "plus"} quiet={saved} busy={busy} onPress={keep} />
            <Button quiet title="Add to phone contacts" icon="person" onPress={() => addToPhone(card)} />
          </Reveal>

          {actions(card).length > 0 && (
            <Reveal order={2} style={s.actions}>
              {actions(card).map(([icon, label, go]) => (
                <Press key={label} label={label} onPress={go} grow style={s.action}>
                  <Icon name={icon} tint={color.gold} />
                  <Text numberOfLines={1} style={s.actionText}>{label}</Text>
                </Press>
              ))}
            </Reveal>
          )}

          {!!card.about && <Reveal order={3}><Panel><Text style={type.body}>{card.about}</Text></Panel></Reveal>}

          {card.companies.map((company, i) => (
            <Reveal key={company.number} order={4 + i}>
              <Press label={company.name} onPress={() => openPage({ kind: "company", number: company.number })} style={s.company}>
                <Avatar uri={company.image} name={company.name} size={48} square />
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={type.heading}>{company.name}</Text>
                  {!!company.detail && <Text numberOfLines={1} style={type.small}>{company.detail}</Text>}
                </View>
                <Icon name="next" size={18} tint={color.dim} />
              </Press>
            </Reveal>
          ))}

          {!!card.address && (
            <Reveal order={5}>
              <Press label="Open the address in maps" onPress={() => Linking.openURL(card.mapsUrl ?? `geo:0,0?q=${encodeURIComponent(card.address!)}`).catch(() => toast("No maps app on this phone.", true))}>
                <Panel><Text style={type.kicker}>Address</Text><Text style={type.body}>{card.address}</Text></Panel>
              </Press>
            </Reveal>
          )}

          <Button quiet title="Full page: gallery and documents" icon="globe" onPress={web} />
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 4 },
  round: { width: 44, height: 44, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: color.raised, borderWidth: 1, borderColor: color.line },
  middle: { flex: 1, justifyContent: "center", alignItems: "stretch", gap: 14, padding: 34 },
  halo: { padding: 7, borderRadius: 80, borderWidth: 1, borderColor: "rgba(212,175,55,0.45)" },
  actions: { flexDirection: "row", gap: 10 },
  action: { alignItems: "center", gap: 7, paddingVertical: 14, borderRadius: 18, backgroundColor: color.raised, borderWidth: 1, borderColor: color.line },
  actionText: { color: color.pearl, fontSize: 11, fontFamily: "Archivo_700Bold" },
  company: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 20, backgroundColor: color.raised, borderWidth: 1, borderColor: color.line },
});
