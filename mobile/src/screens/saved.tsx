// The pages this person has kept. A copy stays on the phone for when there is no signal.
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useData } from "../data";
import type { Target } from "../link";
import { loadSaved, type Card } from "../public";
import { color, type } from "../theme";
import { Avatar, Button, Icon, Panel, Press, Reveal, Spinner } from "../ui";

export function Saved({ back, openPage, changed }: { back: () => void; openPage: (t: Target) => void; changed: unknown }) {
  const insets = useSafeAreaInsets();
  const { accountId } = useData();
  const [state, setState] = useState<{ cards: Card[]; old: boolean } | { error: string }>();
  const [attempt, setAttempt] = useState(0);

  // Loads again when a page opened from here is closed, since it may have been removed.
  useEffect(() => {
    if (!changed) loadSaved(accountId).then(setState, (error: Error) => setState({ error: error.message }));
  }, [accountId, changed, attempt]);

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: insets.bottom + 30 }}>
      <Press label="Back" onPress={back} style={s.round}><Icon name="back" /></Press>
      <Reveal>
        <Text style={type.kicker}>People and companies you kept</Text>
        <Text style={type.display}>Saved.</Text>
      </Reveal>
      {!state && <View style={{ alignItems: "center", padding: 40 }}><Spinner size={30} /></View>}
      {state && "error" in state && (
        <>
          <Text style={type.body}>{state.error}</Text>
          <Button title="Try again" onPress={() => { setState(undefined); setAttempt((n) => n + 1); }} />
        </>
      )}
      {state && "cards" in state && state.old && <Text style={[type.small, { color: color.gold }]}>No connection. These are the copies from last time.</Text>}
      {state && "cards" in state && state.cards.length === 0 && (
        <Panel><Text style={type.body}>Nothing saved yet. Open anyone&apos;s VEYLOQ link on this phone and tap Save to VEYLOQ.</Text></Panel>
      )}
      {state && "cards" in state && state.cards.map((card, i) => (
        <Reveal key={card.number} order={i}>
          <Press label={card.name} onPress={() => openPage({ kind: card.kind, number: card.number })} style={s.row}>
            <Avatar uri={card.image} name={card.name} size={52} square={card.square} />
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={type.heading}>{card.name}</Text>
              {!!card.detail && <Text numberOfLines={1} style={type.small}>{card.detail}</Text>}
            </View>
            <Icon name="next" size={18} tint={color.dim} />
          </Press>
        </Reveal>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  round: { width: 44, height: 44, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: color.raised, borderWidth: 1, borderColor: color.line },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 20, backgroundColor: color.raised, borderWidth: 1, borderColor: color.line },
});
