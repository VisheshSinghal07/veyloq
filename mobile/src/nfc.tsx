import { useCallback, useEffect, useState } from "react";
import { AppState, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Button } from "./button";
import * as card from "./card";
import { color, SITE, ui, type PageLink } from "./common";

type Props = { links: PageLink[]; onSignIn: () => void; onHelp: () => void };

export function NfcCard({ links, onSignIn, onHelp }: Props) {
  const [support, setSupport] = useState<card.Support>();
  const [chosen, setChosen] = useState("");
  const [typed, setTyped] = useState("");
  const [waiting, setWaiting] = useState<"write" | "read">();
  const [result, setResult] = useState("");

  const check = useCallback(() => void card.support().then(setSupport).catch(() => setSupport("none")), []);
  useEffect(() => {
    check();
    // NFC may have been switched on in settings while the app was in the background.
    const sub = AppState.addEventListener("change", (state) => state === "active" && check());
    return () => {
      sub.remove();
      void card.cancel();
    };
  }, [check]);

  const manual = typed.trim() && `https://${typed.trim().replace(/^https?:\/\//i, "")}`;
  const url = manual || (links.some((l) => l.url === chosen) ? chosen : links[0]?.url ?? "");
  const page = links.find((l) => l.url === url);

  const run = async (kind: "write" | "read") => {
    setResult("");
    setWaiting(kind);
    try {
      if (kind === "write") {
        await card.write(url);
        setResult(`✓ Card is ready. It opens ${url}`);
      } else {
        const found = await card.read();
        const name = links.find((l) => l.url === found)?.name;
        setResult(found ? `This card opens ${found}${name ? ` (${name})` : ""}` : "This card is empty.");
      }
    } catch (error) {
      setResult(card.explain(error));
    }
    setWaiting(undefined);
  };

  return (
    <ScrollView style={ui.screen} contentContainerStyle={ui.content} keyboardShouldPersistTaps="handled">
      <Text style={ui.title}>NFC card</Text>
      <Text style={ui.text}>Put one of your pages on a card. A phone touched to the card opens that page.</Text>

      {support === "none" && <View style={ui.panel}><Text style={ui.heading}>This phone has no NFC</Text><Text style={ui.text}>Use another phone to write the card.</Text></View>}
      {support === "off" && (
        <View style={ui.panel}>
          <Text style={ui.heading}>NFC is switched off</Text>
          <Button label="Open NFC settings" onPress={() => void card.openSettings()} />
        </View>
      )}

      <Text style={ui.heading}>1. Choose the page</Text>
      {links.length === 0 && (
        <View style={ui.panel}>
          <Text style={ui.text}>Sign in on the Dashboard tab and your pages appear here.</Text>
          <Button label="Go to Dashboard" outline onPress={onSignIn} />
        </View>
      )}
      {links.map((link) => (
        <Pressable key={link.url} accessibilityRole="radio" accessibilityState={{ checked: url === link.url }}
          onPress={() => { setChosen(link.url); setTyped(""); setResult(""); }} style={[ui.panel, url === link.url && ui.chosen]}>
          <Text style={ui.heading}>{link.name}</Text>
          <Text style={ui.text}>{link.url.replace("https://", "")}{link.live ? "" : "  ·  not published yet"}</Text>
        </Pressable>
      ))}
      <TextInput value={typed} onChangeText={setTyped} placeholder={`Or paste a link, e.g. ${SITE.replace("https://", "")}/u/…`}
        placeholderTextColor={color.silver} autoCapitalize="none" autoCorrect={false} keyboardType="url" style={[ui.panel, { color: color.pearl }]} />
      {page && !page.live && <Text style={ui.text}>Publish this page before handing out the card, or visitors will not see it.</Text>}

      <Text style={ui.heading}>2. Write the card</Text>
      <Text style={ui.text}>Anything already on the card is replaced.</Text>
      {waiting ? (
        <View style={[ui.panel, ui.chosen]}>
          <Text style={ui.heading}>Hold the card to your phone…</Text>
          <Text style={ui.text}>{Platform.OS === "ios" ? "Against the top edge." : "Against the back, near the middle."} Keep it still.</Text>
          <Button label="Cancel" outline onPress={() => { void card.cancel(); setWaiting(undefined); }} />
        </View>
      ) : (
        <>
          <Button label="Write to card" disabled={support !== "ready" || !url} onPress={() => void run("write")} />
          <Button label="Check what is on a card" outline disabled={support !== "ready"} onPress={() => void run("read")} />
        </>
      )}
      {!!result && <View style={ui.panel}><Text style={[ui.text, { color: color.pearl }]} selectable>{result}</Text></View>}
      <Button label="How to set up a card" outline onPress={onHelp} />
    </ScrollView>
  );
}
