import { requireOptionalNativeModule } from "expo";

/** One line of writing and how tall its letters are. */
export type Line = { text: string; size: number };

const native = requireOptionalNativeModule<{ read: (uri: string) => Promise<Line[]> }>("CardReader");

export function readLines(uri: string) {
  if (!native) throw new Error("Scanning is not available on this phone. Type the details in instead.");
  return native.read(uri).catch(() => {
    throw new Error("That picture could not be read. Try a clearer photo, or type the details in.");
  });
}
