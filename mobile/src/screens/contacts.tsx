import { readLines } from "../../modules/card-reader";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { Linking, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { parseCard } from "../card-text";
import { check, cleanEmail, useData, useStore, type Lead } from "../data";
import { supabase } from "../supabase";
import { color, font, type } from "../theme";
import { Avatar, Button, Field, Icon, Overlay, Pill, Press, Reveal, useToast, type IconName, useConfirm } from "../ui";

const STATUS = { new: ["New", color.gold], contacted: ["Contacted", "#7db4ff"], done: ["Done", color.green] } as const;
const FILTERS = ["all", "new", "contacted", "done"] as const;

type Draft = { name: string; phone: string; email: string; note: string; scanned: boolean };
const EMPTY: Draft = { name: "", phone: "", email: "", note: "", scanned: false };

/** Photographs a paper card and reads it on the phone itself. */
async function scan(from: "camera" | "gallery"): Promise<Draft | undefined> {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 1, allowsEditing: true };
  if (from === "camera" && !(await ImagePicker.requestCameraPermissionsAsync()).granted) throw new Error("Allow the camera to scan a card.");
  const picked = await (from === "camera" ? ImagePicker.launchCameraAsync(options) : ImagePicker.launchImageLibraryAsync(options));
  if (picked.canceled) return;
  const read = await readLines(picked.assets[0].uri);
  const lines = read.map((l) => ({ words: l.text.split(/\s+/).map((text) => ({ text, sure: 100 })), size: l.size }));
  if (!lines.length) throw new Error("No writing was found. Try again in better light, filling the frame with the card.");
  const card = parseCard(lines);
  return {
    name: card.name.slice(0, 80), phone: (card.phones[0] ?? "").slice(0, 30), email: card.email.slice(0, 200), scanned: true,
    note: [card.title, card.company, ...card.phones.slice(1), card.website, card.address].filter(Boolean).join(" · ").slice(0, 500),
  };
}

function Reach({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Press grow label={label} onPress={onPress} style={s.reach}>
      <Icon name={icon} tint={color.gold} />
      <Text style={s.reachText}>{label}</Text>
    </Press>
  );
}

export function Contacts() {
  const d = useData();
  const toast = useToast();
  const confirm = useConfirm();
  const { refresh } = useStore();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [openId, setOpen] = useState<string>();
  const [choosing, setChoosing] = useState(false);
  const [draft, setDraft] = useState<Draft>();
  const [busy, setBusy] = useState(false);

  const q = query.trim().toLowerCase();
  const list = d.leads.filter((l) => (filter === "all" || l.status === filter) && (!q || [l.name, l.phone, l.email, l.note].join(" ").toLowerCase().includes(q)));
  const lead = d.leads.find((l) => l.id === openId);

  async function add(from: "camera" | "gallery") {
    setChoosing(false);
    setBusy(true);
    try {
      const found = await scan(from);
      if (found) setDraft(found);
    } catch (error) {
      toast((error as Error).message, true);
    }
    setBusy(false);
  }

  async function save() {
    if (!draft) return;
    setBusy(true);
    try {
      const name = draft.name.trim();
      const phone = draft.phone.trim() || null;
      const email = cleanEmail(draft.email);
      if (!name) throw new Error("Enter a name.");
      if (!phone && !email) throw new Error("Add a phone number or an email address.");
      check(await supabase.from("leads").insert({ account_id: d.accountId, name, phone, email, note: draft.note.trim() || null, source: "scan" }));
      await refresh();
      setDraft(undefined);
      toast("Contact saved.");
    } catch (error) {
      toast((error as Error).message, true);
    }
    setBusy(false);
  }

  async function mark(lead: Lead, status: Lead["status"]) {
    try {
      check(await supabase.from("leads").update({ status }).eq("id", lead.id).eq("account_id", d.accountId));
      await refresh();
    } catch {
      toast("Could not change it. Check your connection.", true);
    }
  }

  const remove = (lead: Lead) =>
    confirm({
      title: "Delete this contact?", message: `${lead.name} will be removed for good.`, yes: "Delete", no: "Keep", danger: true,
      onYes: async () => {
        try {
          check(await supabase.from("leads").delete().eq("id", lead.id).eq("account_id", d.accountId));
          setOpen(undefined);
          await refresh();
          toast("Contact deleted.");
        } catch {
          toast("Could not delete it. Check your connection.", true);
        }
      },
    });

  const reach = (url: string) => Linking.openURL(url).catch(() => toast("No app on this phone can do that.", true));

  return (
    <>
      <Reveal>
        <Text style={type.kicker}>People you have met</Text>
        <Text style={type.display}>Contacts.</Text>
      </Reveal>
      <Reveal order={1}>
        <Button title="Add a contact" icon="scan" busy={busy && !draft} onPress={() => setChoosing(true)} />
      </Reveal>
      <Reveal order={2} style={{ gap: 12 }}>
        <View style={s.search}>
          <Icon name="search" size={19} tint={color.dim} />
          <TextInput value={query} onChangeText={setQuery} placeholder="Search name, number or company" placeholderTextColor={color.dim} selectionColor={color.gold} style={s.input} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {FILTERS.map((f) => (
            <Press key={f} label={f} onPress={() => setFilter(f)} style={[s.chip, filter === f && s.chipOn]}>
              <Text style={[s.chipText, filter === f && { color: "#0b0a06" }]}>{f === "all" ? `All ${d.leads.length}` : STATUS[f][0]}</Text>
            </Press>
          ))}
        </ScrollView>
      </Reveal>

      {!list.length && (
        <Reveal order={3} style={s.empty}>
          <Icon name="people" size={40} tint={color.gold} />
          <Text style={[type.body, { textAlign: "center" }]}>{d.leads.length ? "Nobody matches that." : "Scan a paper card, or share your page, and your contacts appear here."}</Text>
        </Reveal>
      )}
      {list.map((l, i) => (
        <Reveal key={l.id} order={i + 3}>
          <Press label={l.name} onPress={() => setOpen(l.id)} style={s.item}>
            <Avatar name={l.name} size={48} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text numberOfLines={1} style={type.heading}>{l.name}</Text>
              <Text numberOfLines={1} style={type.small}>{l.phone || l.email}</Text>
            </View>
            <View><Pill text={STATUS[l.status][0]} tint={STATUS[l.status][1]} /></View>
          </Press>
        </Reveal>
      ))}

      <Overlay open={!!lead} onClose={() => setOpen(undefined)}>
        {lead && (
          <>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
              <Avatar name={lead.name} size={58} />
              <View style={{ flex: 1 }}>
                <Text style={type.title}>{lead.name}</Text>
                <Text style={type.small}>{lead.source === "scan" ? "Added by you" : "Shared with you"} · {new Date(lead.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", gap: 10 }}>
              {lead.phone && <Reach icon="phone" label="Call" onPress={() => reach(`tel:${lead.phone!.replace(/[^\d+]/g, "")}`)} />}
              {lead.phone && <Reach icon="chat" label="WhatsApp" onPress={() => reach(`https://wa.me/${lead.phone!.replace(/\D/g, "")}`)} />}
              {lead.email && <Reach icon="mail" label="Email" onPress={() => reach(`mailto:${encodeURIComponent(lead.email!).replace(/%40/g, "@")}`)} />}
            </View>
            {[lead.phone, lead.email, lead.note].filter(Boolean).map((line, i) => <Text key={i} selectable style={type.body}>{line}</Text>)}
            <View style={{ flexDirection: "row", gap: 8 }}>
              {(Object.keys(STATUS) as Lead["status"][]).map((status) => (
                <Press key={status} grow label={STATUS[status][0]} onPress={() => mark(lead, status)} style={[s.chip, { alignItems: "center" }, lead.status === status && s.chipOn]}>
                  <Text style={[s.chipText, lead.status === status && { color: "#0b0a06" }]}>{STATUS[status][0]}</Text>
                </Press>
              ))}
            </View>
            <Button danger title="Delete contact" icon="trash" onPress={() => remove(lead)} />
          </>
        )}
      </Overlay>

      <Overlay open={choosing} onClose={() => setChoosing(false)}>
        <Text style={type.title}>Add a contact</Text>
        <Text style={type.body}>Photograph their paper card and the details are filled in for you. It is read on your phone.</Text>
        <Button title="Scan with the camera" icon="camera" onPress={() => add("camera")} />
        <Button quiet title="Use a photo from the gallery" icon="image" onPress={() => add("gallery")} />
        <Button quiet title="Type it in" icon="edit" onPress={() => { setChoosing(false); setDraft(EMPTY); }} />
      </Overlay>

      <Overlay open={!!draft} onClose={() => setDraft(undefined)}>
        {draft && (
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12 }}>
            <Text style={type.title}>{draft.scanned ? "Check the details" : "New contact"}</Text>
            <Field label="Name" value={draft.name} onChangeText={(name) => setDraft({ ...draft, name })} maxLength={80} />
            <Field label="Phone" value={draft.phone} onChangeText={(phone) => setDraft({ ...draft, phone })} maxLength={30} keyboardType="phone-pad" />
            <Field label="Email" value={draft.email} onChangeText={(email) => setDraft({ ...draft, email })} maxLength={200} autoCapitalize="none" keyboardType="email-address" />
            <Field label="Note" value={draft.note} onChangeText={(note) => setDraft({ ...draft, note })} maxLength={500} multiline />
            <Button title="Save contact" icon="check" busy={busy} onPress={save} />
          </ScrollView>
        )}
      </Overlay>
    </>
  );
}

const s = StyleSheet.create({
  search: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: color.raised, borderRadius: 16, borderWidth: 1, borderColor: color.line, paddingHorizontal: 14 },
  input: { flex: 1, minHeight: 50, color: color.pearl, fontFamily: font.body, fontSize: 14 },
  chip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 99, borderWidth: 1, borderColor: color.line, backgroundColor: color.panel },
  chipOn: { backgroundColor: color.gold, borderColor: color.gold },
  chipText: { color: color.silver, fontFamily: font.bold, fontSize: 12 },
  item: { flexDirection: "row", alignItems: "center", gap: 13, padding: 14, borderRadius: 20, backgroundColor: color.panel, borderWidth: 1, borderColor: color.line },
  empty: { alignItems: "center", gap: 14, padding: 34 },
  reach: { height: 70, borderRadius: 18, backgroundColor: color.raised, borderWidth: 1, borderColor: color.line, alignItems: "center", justifyContent: "center", gap: 5 },
  reachText: { color: color.pearl, fontFamily: font.bold, fontSize: 12 },
});
