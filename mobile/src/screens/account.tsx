import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { SITE } from "../config";
import { forget, useData } from "../data";
import { DeleteAccount } from "../delete-account";
import { useNav } from "../nav";
import { assetUrl, supabase } from "../supabase";
import { color, type } from "../theme";
import { Avatar, Button, Icon, Panel, Press, Reveal, type IconName, useConfirm } from "../ui";

export function Account() {
  const d = useData();
  const nav = useNav();
  const confirm = useConfirm();
  const [deleting, setDeleting] = useState(false);
  const web = (path: string) => WebBrowser.openBrowserAsync(`${SITE}${path}`, { toolbarColor: color.ink });
  const rows: [IconName, string, () => void][] = [
    ["edit", "Edit my profile", () => nav.open({ name: "edit", id: d.profile.id })],
    ["palette", "Colours and style (website)", () => web("/admin/customize")],
    ["pages", "Saved pages", () => nav.open({ name: "saved", id: "" })],
    ["globe", "Open VEYLOQ website", () => web("")],
    ["help", "Privacy", () => web("/privacy")],
    ["help", "Terms", () => web("/terms")],
    ["trash", "Delete my account", () => setDeleting(true)],
  ];
  const signOut = () =>
    confirm({
      title: "Sign out?", message: "You stay signed in until you choose this. Afterwards you will need your password.", yes: "Sign out", no: "Stay",
      onYes: async () => { await forget(); await supabase.auth.signOut({ scope: "local" }); },
    });
  return (
    <>
      <Reveal>
        <Text style={type.kicker}>Signed in</Text>
        <Text style={type.display}>Account.</Text>
      </Reveal>
      <Reveal order={1}>
        <Panel style={s.who}>
          <Avatar uri={assetUrl(d.profile.photo_path)} name={d.profile.full_name} size={56} />
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={type.title}>{d.profile.full_name}</Text>
            <Text numberOfLines={1} style={type.small}>{d.email}</Text>
          </View>
        </Panel>
      </Reveal>
      <Reveal order={2}>
        <Panel style={{ paddingVertical: 4, gap: 0 }}>
          {rows.map(([icon, label, go], i) => (
            <Press key={label} label={label} onPress={go} style={[s.row, i > 0 && s.ruled]}>
              <Icon name={icon} size={20} tint={color.gold} />
              <Text style={[type.heading, { flex: 1 }]}>{label}</Text>
              <Icon name="next" size={18} tint={color.dim} />
            </Press>
          ))}
        </Panel>
      </Reveal>
      <Reveal order={3}><Button quiet title="Sign out" icon="out" onPress={signOut} /></Reveal>
      <Text style={[type.small, { textAlign: "center" }]}>VEYLOQ 2.1</Text>
      <DeleteAccount open={deleting} close={() => setDeleting(false)} />
    </>
  );
}

const s = StyleSheet.create({
  who: { flexDirection: "row", alignItems: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 17 },
  ruled: { borderTopWidth: 1, borderColor: color.line },
});
