import { SITE } from "./config";

/** A public page, as named by its web address. */
export type Target = { kind: "company" | "profile" | "member"; number: string };

export const pageUrl = ({ kind, number }: Target) => `${SITE}/${kind === "profile" ? "u/" : kind === "member" ? "p/" : ""}${number}`;

/** The page a link points to, or nothing if it is not one of ours. */
export function readLink(url: string | null | undefined): Target | undefined {
  const found = /^https:\/\/([^/?#]+)\/(?:(u|p)\/)?(\d{10})\/?(?:[?#]|$)/i.exec(url ?? "");
  if (!found || found[1].toLowerCase() !== SITE.replace(/^https?:\/\//, "").toLowerCase()) return;
  return { kind: found[2] === "u" ? "profile" : found[2] === "p" ? "member" : "company", number: found[3] };
}
