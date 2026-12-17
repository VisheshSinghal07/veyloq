import * as Clipboard from "expo-clipboard";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { ScrollView, Share, StyleSheet, Switch, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SITE } from "../config";
import { changePicture, check, pagesOf, useData, useStore, type Page } from "../data";
import { useNav } from "../nav";
import { Qr } from "../qr";
import { supabase } from "../supabase";
import { color, font, type } from "../theme";
import { Avatar, Button, Field, Icon, Overlay, Panel, Pill, Press, Reveal, useToast, type IconName, useConfirm } from "../ui";

export function Pages() {
  const d = useData();
  const nav = useNav();
  const toast = useToast();
  const { refresh } = useStore();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const pages = pagesOf(d);

  async function add() {
    if (!name.trim()) return toast("Enter the company name.", true);
    setBusy(true);
    const { data, error } = await supabase.from("businesses").insert({ company_name: name.trim().slice(0, 80), account_id: d.accountId, sort_order: 100 }).select("id").single();
    if (error) toast(`Could not add it: ${error.message}`, true);
    else {
      await refresh();
      setAdding(false);
      setName("");
      nav.open({ name: "edit", id: data.id });
    }
    setBusy(false);
  }

  return (
    <>
      <Reveal>
        <Text style={type.kicker}>One identity, every company</Text>
        <Text style={type.display}>My pages.</Text>
      </Reveal>
      {pages.map((page, i) => (
        <Reveal key={page.id} order={i + 1}>
          <Press label={page.name} onPress={() => nav.open({ name: "page", id: page.id })} style={s.item}>
            <Avatar uri={page.image} name={page.name} size={58} square={page.kind === "company"} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text numberOfLines={1} style={type.title}>{page.name}</Text>
              <Text numberOfLines={1} style={type.small}>{page.note}</Text>
              <Pill text={page.live ? "Live" : "Draft"} tint={page.live ? color.green : color.silver} />
            </View>
            <Icon name="next" tint={color.dim} />
          </Press>
        </Reveal>
      ))}
      <Reveal order={pages.length + 1}>
        <Button quiet title="Add a company" icon="plus" onPress={() => setAdding(true)} />
      </Reveal>
      <Overlay open={adding} onClose={() => setAdding(false)}>
        <Text style={type.title}>Add a company</Text>
        <Field label="Company name" value={name} onChangeText={setName} maxLength={80} autoFocus onSubmitEditing={add} />
        <Button title="Add company" busy={busy} onPress={add} />
      </Overlay>
    </>
  );
}

function Action({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Press grow label={label} onPress={onPress} style={s.action}>
      <Icon name={icon} tint={color.gold} />
      <Text style={s.actionText}>{label}</Text>
    </Press>
  );
}

export function PageDetail({ id, back }: { id: string; back: () => void }) {
  const d = useData();
  const nav = useNav();
  const toast = useToast();
  const confirm = useConfirm();
  const insets = useSafeAreaInsets();
  const { refresh } = useStore();
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const found = pagesOf(d).find((p) => p.id === id);
  if (!found) return null;
  const page: Page = found;
  const company = page.kind === "company";

  async function publish(live: boolean) {
    setBusy(true);
    try {
      check(await supabase.from(company ? "businesses" : "profiles").update({ status: live ? "published" : "draft", updated_at: new Date().toISOString() }).eq("id", id).eq("account_id", d.accountId));
      await refresh();
      toast(live ? "Your page is live." : "Saved as a draft. Visitors cannot see it.");
    } catch {
      toast("Could not change it. Check your connection.", true);
    }
    setBusy(false);
  }

  async function picture(from: "camera" | "gallery") {
    setPicking(false);
    setBusy(true);
    try {
      if (await changePicture(d, page, from)) {
        await refresh();
        toast("Picture updated.");
      }
    } catch (error) {
      toast((error as Error).message, true);
    }
    setBusy(false);
  }

  const share = () => (page.live ? Share.share({ message: `${page.name}\n${page.url}` }) : toast("Publish the page first, then share it.", true));
  const website = () =>
    confirm({
      title: "Opens the website", message: "These are edited on the VEYLOQ website. You may be asked to sign in there.", yes: "Open", no: "Not now",
      onYes: () => WebBrowser.openBrowserAsync(`${SITE}${company ? `/admin/companies/${id}` : "/admin/customize"}`, { toolbarColor: color.ink }),
    });

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: insets.bottom + 40 }}>
      <View style={s.top}>
        <Press label="Back" onPress={back} style={s.round}><Icon name="back" /></Press>
        <View style={{ flex: 1 }} />
        <Press label="Edit" onPress={() => nav.open({ name: "edit", id })} style={s.round}><Icon name="edit" size={20} /></Press>
      </View>

      <Reveal style={{ alignItems: "center", gap: 10 }}>
        <Press label={company ? "Change logo" : "Change photo"} onPress={() => setPicking(true)}>
          <Avatar uri={page.image} name={page.name} size={104} square={company} />
          <View style={s.badge}><Icon name="camera" size={16} tint="#0b0a06" weight={2.2} /></View>
        </Press>
        <Text style={[type.display, { textAlign: "center", fontSize: 26, lineHeight: 30 }]}>{page.name}</Text>
        <Text style={type.body}>{page.note}</Text>
      </Reveal>

      <Reveal order={1}>
        <Panel style={s.live}>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={type.heading}>{page.live ? "Published" : "Draft"}</Text>
            <Text style={type.small}>{page.live ? "Anyone with the link can open it." : "Only you can see it."}</Text>
          </View>
          <Switch value={page.live} disabled={busy} onValueChange={publish} thumbColor={page.live ? color.gold : "#888"} trackColor={{ true: "rgba(212,175,55,0.4)", false: "#2c2c28" }} accessibilityLabel="Published" />
        </Panel>
      </Reveal>

      <Reveal order={2} style={s.qr}>
        <Qr url={page.url} size={230} />
        <Text numberOfLines={1} style={s.url}>{page.url.replace("https://", "")}</Text>
      </Reveal>

      <Reveal order={3} style={{ flexDirection: "row", gap: 10 }}>
        <Action icon="share" label="Share" onPress={share} />
        <Action icon="copy" label="Copy" onPress={async () => { await Clipboard.setStringAsync(page.url); toast("Link copied."); }} />
        <Action icon="eye" label="View" onPress={() => (page.live ? WebBrowser.openBrowserAsync(`${page.url}?app=1`, { toolbarColor: color.ink }) : toast("Publish the page to view it.", true))} />
      </Reveal>

      <Reveal order={4} style={{ gap: 10 }}>
        <Button title="Write to an NFC card" icon="nfc" onPress={() => nav.go("card", { cardPage: id })} />
        <Button quiet title="Edit details" icon="edit" onPress={() => nav.open({ name: "edit", id })} />
        <Button quiet title={company ? "Gallery, documents and team" : "Colours and style"} icon={company ? "image" : "palette"} onPress={website} />
      </Reveal>

      <Overlay open={picking} onClose={() => setPicking(false)}>
        <Text style={type.title}>{company ? "Company logo" : "Your photograph"}</Text>
        <Button title="Take a photo" icon="camera" onPress={() => picture("camera")} />
        <Button quiet title="Choose from gallery" icon="image" onPress={() => picture("gallery")} />
      </Overlay>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  item: { flexDirection: "row", alignItems: "center", gap: 14, padding: 16, borderRadius: 22, backgroundColor: color.panel, borderWidth: 1, borderColor: color.line },
  top: { flexDirection: "row" },
  round: { width: 46, height: 46, borderRadius: 16, backgroundColor: color.raised, borderWidth: 1, borderColor: color.line, alignItems: "center", justifyContent: "center" },
  badge: { position: "absolute", right: -4, bottom: -4, width: 34, height: 34, borderRadius: 17, backgroundColor: color.gold, alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: color.ink },
  live: { flexDirection: "row", alignItems: "center" },
  qr: { alignItems: "center", gap: 12, backgroundColor: "#f6f4ee", borderRadius: 26, padding: 18 },
  url: { color: "#3d3b36", fontFamily: font.bold, fontSize: 12 },
  action: { height: 74, borderRadius: 20, backgroundColor: color.panel, borderWidth: 1, borderColor: color.line, alignItems: "center", justifyContent: "center", gap: 6 },
  actionText: { color: color.pearl, fontFamily: font.bold, fontSize: 12 },
});
