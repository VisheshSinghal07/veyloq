// Deleting the account from inside the app, which the Play Store requires of apps that create accounts.
import { useState } from "react";
import { Text } from "react-native";
import { forget } from "./data";
import { supabase } from "./supabase";
import { color, type } from "./theme";
import { Button, Field, Overlay, useToast } from "./ui";

async function emptyFolder(bucket: string, folder: string) {
  const { data, error } = await supabase.storage.from(bucket).list(folder, { limit: 1000 });
  if (error) throw error;
  const files: string[] = [];
  for (const entry of data ?? []) {
    // Folders are listed without an id.
    if (entry.id) files.push(`${folder}/${entry.name}`);
    else await emptyFolder(bucket, `${folder}/${entry.name}`);
  }
  if (files.length) {
    const removed = await supabase.storage.from(bucket).remove(files);
    if (removed.error) throw removed.error;
  }
}

async function deleteAccount() {
  const { data: { user }, error: signedOut } = await supabase.auth.getUser();
  if (signedOut || !user) throw signedOut ?? new Error("Not signed in");
  // Only accounts nobody else owns go, so only their files may be removed.
  const sole = await supabase.rpc("sole_owned_accounts");
  if (sole.error) throw sole.error;
  // Files first: once the account is gone, nobody is allowed to remove them.
  for (const id of sole.data as string[]) for (const bucket of ["brand-assets", "documents"]) await emptyFolder(bucket, id);
  const gone = await supabase.rpc("delete_my_account");
  if (gone.error) throw gone.error;
  await forget();
  await supabase.auth.signOut({ scope: "local" });
}

export function DeleteAccount({ open, close }: { open: boolean; close: () => void }) {
  const toast = useToast();
  const [word, setWord] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  async function go() {
    setBusy(true);
    setProblem("");
    try {
      await deleteAccount();
      toast("Your account has been deleted.");
    } catch {
      // Shown in the popup: a toast would be hidden behind it.
      setProblem("Could not delete the account. Check your internet and try again.");
      setBusy(false);
    }
  }
  const leave = () => { setWord(""); setProblem(""); close(); };
  return (
    <Overlay popup open={open} onClose={busy ? () => {} : leave}>
      <Text style={type.title}>Delete your account?</Text>
      <Text style={type.body}>Your pages, files, contacts and links are removed for good. Printed cards and QR codes will stop working.</Text>
      <Field label="Type DELETE to confirm" value={word} onChangeText={setWord} autoCapitalize="characters" autoCorrect={false} />
      {!!problem && <Text accessibilityLiveRegion="assertive" style={[type.small, { color: color.red, textAlign: "center" }]}>{problem}</Text>}
      <Button title="Delete for ever" busy={busy} disabled={word.trim() !== "DELETE"} onPress={go} />
      <Button quiet title="Keep my account" disabled={busy} onPress={leave} />
      <Text style={[type.small, { color: color.red, textAlign: "center" }]}>This cannot be undone.</Text>
    </Overlay>
  );
}
