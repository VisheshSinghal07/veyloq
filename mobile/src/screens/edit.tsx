import { useState } from "react";
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { cleanEmail, cleanPhone, cleanWeb, useData, useStore } from "../data";
import { supabase } from "../supabase";
import { color, type } from "../theme";
import { Button, Field, Icon, Press, Reveal, useToast } from "../ui";

type Kind = "text" | "long" | "phone" | "email" | "web";
type Row = [key: string, label: string, max: number, kind?: Kind];

const PROFILE: [string, Row[]][] = [
  ["About you", [["full_name", "Your name", 80], ["designation", "Designation", 120], ["headline", "Headline", 120], ["statement", "Short statement", 300, "long"], ["background", "Your story", 2000, "long"], ["group_name", "Group name", 80]]],
  ["Contact", [["phone", "Phone", 30, "phone"], ["whatsapp", "WhatsApp", 30, "phone"], ["email", "Email", 200, "email"], ["linkedin_url", "LinkedIn", 300, "web"], ["office_address", "Office address", 300, "long"]]],
];
const COMPANY: [string, Row[]][] = [
  ["The company", [["company_name", "Company name", 80], ["tagline", "Tagline", 120], ["industry", "Industry", 60], ["designation", "Your role here", 120], ["description", "Short description", 240, "long"], ["about", "About", 3000, "long"]]],
  ["Contact", [["phone", "Phone", 30, "phone"], ["whatsapp", "WhatsApp", 30, "phone"], ["email", "Email", 200, "email"], ["website", "Website", 300, "web"], ["address", "Address", 300, "long"]]],
];

export function Edit({ id, back }: { id: string; back: () => void }) {
  const d = useData();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const { refresh } = useStore();
  const company = d.companies.find((c) => c.id === id);
  const groups = company ? COMPANY : PROFILE;
  const row = (company ?? d.profile) as unknown as Record<string, string | null>;
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(groups.flatMap(([, rows]) => rows.map(([key]) => [key, row[key] ?? ""]))));
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      const changes: Record<string, string | null> = {};
      for (const [, rows] of groups) {
        for (const [key, label, , kind] of rows) {
          const value = values[key].trim();
          if (value === (row[key] ?? "")) continue; // only what was changed is sent
          if ((key === "full_name" || key === "company_name") && !value) throw new Error(`${label} is needed.`);
          changes[key] = kind === "phone" ? cleanPhone(value) : kind === "web" ? cleanWeb(value) : kind === "email" ? cleanEmail(value) : value || null;
        }
      }
      if (Object.keys(changes).length) {
        const { error } = await supabase.from(company ? "businesses" : "profiles").update({ ...changes, updated_at: new Date().toISOString() }).eq("id", id).eq("account_id", d.accountId);
        if (error) throw new Error("Could not save. Check your connection and try again.");
        await refresh();
        toast("Saved.");
      }
      back();
    } catch (error) {
      toast((error as Error).message, true);
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <View style={s.head}>
        <Press label="Back" onPress={back} style={s.round}><Icon name="back" /></Press>
        <Text numberOfLines={1} style={[type.title, { flex: 1 }]}>{company ? company.company_name : "My profile"}</Text>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, gap: 14 }}>
        {groups.map(([title, rows], g) => (
          <Reveal key={title} order={g} style={{ gap: 14 }}>
            <Text style={[type.kicker, { marginTop: 8 }]}>{title}</Text>
            {rows.map(([key, label, max, kind]) => (
              <Field
                key={key} label={label} maxLength={max} multiline={kind === "long"} value={values[key]}
                onChangeText={(text) => setValues((now) => ({ ...now, [key]: text }))}
                keyboardType={kind === "phone" ? "phone-pad" : kind === "email" ? "email-address" : kind === "web" ? "url" : "default"}
                autoCapitalize={kind === "email" || kind === "web" ? "none" : "sentences"}
                placeholder={kind === "phone" ? "+91 98765 43210" : kind === "web" ? "company.com" : undefined}
              />
            ))}
          </Reveal>
        ))}
      </ScrollView>
      <View style={[s.foot, { paddingBottom: insets.bottom + 14 }]}>
        <Button title="Save changes" icon="check" busy={busy} onPress={save} />
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderColor: color.line },
  round: { width: 46, height: 46, borderRadius: 16, backgroundColor: color.raised, borderWidth: 1, borderColor: color.line, alignItems: "center", justifyContent: "center" },
  foot: { paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, borderColor: color.line },
});
