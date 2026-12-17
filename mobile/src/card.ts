import { Platform } from "react-native";
import NfcManager, { Ndef, NfcError, NfcTech } from "react-native-nfc-manager";

export type Support = "ready" | "off" | "none";

export async function support(): Promise<Support> {
  if (!(await NfcManager.isSupported().catch(() => false))) return "none";
  await NfcManager.start();
  if (Platform.OS === "android" && !(await NfcManager.isEnabled())) return "off";
  return "ready";
}

export const openSettings = () => NfcManager.goToNfcSetting();
export const cancel = () => NfcManager.cancelTechnologyRequest().catch(() => {});

const addressIn = (records: { payload: number[] }[] | undefined) =>
  records?.[0] ? Ndef.uri.decodePayload(Uint8Array.from(records[0].payload)) : "";

/** Waits for a card, then puts the web address on it and reads it back. */
export async function write(url: string) {
  try {
    await NfcManager.requestTechnology(Platform.OS === "android" ? [NfcTech.Ndef, NfcTech.NdefFormatable] : NfcTech.Ndef, {
      alertMessage: "Hold the card against the top of your iPhone",
    });
    const bytes = Ndef.encodeMessage([Ndef.uriRecord(url)]);
    const tag = await NfcManager.getTag();
    // A brand new card on Android may still need formatting.
    if (Platform.OS === "android" && !tag?.techTypes?.some((t) => t.endsWith(".Ndef"))) {
      await NfcManager.ndefFormatableHandlerAndroid.formatNdef(bytes);
      return;
    }
    await NfcManager.ndefHandler.writeNdefMessage(bytes);
    const saved = await NfcManager.ndefHandler.getNdefMessage();
    if (addressIn(saved?.ndefMessage as { payload: number[] }[] | undefined) !== url) throw new Error("The card did not keep the link. Try again.");
  } finally {
    await cancel();
  }
}

/** The address already on a card, or an empty string. */
export async function read(): Promise<string> {
  try {
    await NfcManager.requestTechnology(NfcTech.Ndef, { alertMessage: "Hold the card against the top of your iPhone" });
    const tag = await NfcManager.getTag();
    return addressIn(tag?.ndefMessage as { payload: number[] }[] | undefined);
  } finally {
    await cancel();
  }
}

export function explain(error: unknown): string {
  if (error instanceof NfcError.UserCancel) return "";
  if (error instanceof NfcError.TagNotWritable || /read.?only|not writable/i.test(String(error))) return "This card is locked and cannot be written. Use another card.";
  if (error instanceof NfcError.TagSizeTooSmall) return "This card is too small for the link. Use an NTAG213 card or larger.";
  if (error instanceof NfcError.TagConnectionLost) return "The card moved away too soon. Hold it still until you see the tick.";
  const message = (error as Error)?.message;
  return message?.startsWith("The card") ? message : "That did not work. Hold the card flat and still against the phone, and try again.";
}
