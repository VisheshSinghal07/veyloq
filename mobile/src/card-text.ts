// Copied from the website's src/lib/card.ts, which reads scanned cards there.
// Sorts the text read from a business card into fields. A best guess: the person checks it before saving.
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
const SITE = /\b(?:https?:\/\/|www\.)[^\s,|]+|\b[a-z0-9-]+\.(?:co\.in|com|in|net|org|io)\b/i;
const PHONE = /\+?\(?\d[\d\s().-]{6,}\d/g;
const COMPANY = /\b(pvt|private|ltd|limited|llp|inc|company|group|industries|enterprises?|traders|trading|solutions|services|logistics|foods|motors|associates|corporation|exports|agency|studio|technologies)\b/i;
const ROLE = /\b(founder|director|manager|ceo|cto|cfo|coo|owner|partner|president|executive|head|engineer|consultant|proprietor|officer|architect|advocate|designer|accountant|chairman)\b/i;
const PIN = /\b\d{3} ?\d{3}\b(?!\d)/;
const PLACE = /\b(road|rd|street|sector|nagar|market|plot|floor|shop|area|phase|building|tower|near|opp|marg|colony|vihar|bagh|complex|estate|industrial|delhi|mumbai|gurugram|gurgaon|noida|pune|india)\b/i;

/** One line as the reader saw it. `size` is how tall its letters are; `sure` is its confidence out of 100. */
export type CardLine = { words: { text: string; sure: number }[]; size: number };

export type Card = { name: string; title: string; company: string; phones: string[]; email: string; website: string; address: string };

/** Indian mobiles are written the same way; anything else stays as printed. */
function tidyPhone(raw: string) {
  // "+91" is often read as "491".
  const value = raw.trim().replace(/^491(?=[ -]?\d{5}[ -]?\d{5}$)/, "+91");
  const digits = value.replace(/\D/g, "");
  const mobile = digits.length === 10 ? digits : digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : "";
  return /^[6-9]/.test(mobile) ? `+91 ${mobile.slice(0, 5)} ${mobile.slice(5)}` : value;
}

const letters = (value: string) => value.toLowerCase().replace(/[^a-z]/g, "");

export function parseCard(read: CardLine[]): Card {
  // Logos, borders and shadows come out as short, doubtful scraps: leave them out.
  const lines = read
    .map((line) => {
      // The reader sometimes doubts one good word in a clear line, so a clear line is kept whole.
      const clear = line.words.reduce((sum, w) => sum + w.sure, 0) / line.words.length >= 65;
      return {
        size: line.size,
        text: line.words.filter((w) => clear || w.sure >= 45 || /[@\d]|www\./i.test(w.text)).map((w) => w.text)
          .filter((t) => /[A-Za-z&+]|\d\d|\d[,-]/.test(t)).join(" ")
          .replace(/^[^A-Za-z0-9+(]+|[^A-Za-z0-9.)]+$/g, "").trim(),
      };
    })
    .filter((l) => /[A-Za-z0-9]{2}/.test(l.text));
  const texts = lines.map((l) => l.text);

  const emails = (texts.join("\n").replace(/ ?@ ?/g, "@").match(EMAIL) ?? []).map((e) => e.toLowerCase());
  const email = emails[0] ?? "";

  const isAddress = (l: string) => !l.includes("@") && (PLACE.test(l) || /(^|[^\d])\d{6}$|-\s?\d{6}\b/.test(l)) && !COMPANY.test(l) && !SITE.test(l);
  const addressLines = texts.filter(isAddress);
  // "Works:" and "Office:" are labels, not part of the address.
  const address = addressLines.map((l) => l.replace(/^(works|office|regd\.? office|head office|address|add)\s*[:-]\s*/i, "")).join(", ").replace(/,\s*,/g, ",");

  const phones = [...new Set(texts
    .filter((l) => !l.includes("@"))
    // A PIN code is not part of a phone number.
    .flatMap((l) => (isAddress(l) ? l.replace(PIN, " ") : l).match(PHONE) ?? [])
    .filter((p) => { const digits = p.replace(/\D/g, "").length; return digits >= 8 && digits <= 13; })
    .map(tidyPhone))];

  const website = (texts.filter((l) => !l.includes("@")).map((l) => l.match(SITE)?.[0]).find(Boolean) ?? "")
    .toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "");

  const free = texts.filter((l) => !l.includes("@") && !SITE.test(l) && !addressLines.includes(l));
  const title = free.find((l) => ROLE.test(l)) ?? "";
  // The company's own web domain often spells its name.
  const domain = letters((website || (email.split("@")[1] ?? "")).split(".")[0]);
  const ownDomain = /^(gmail|yahoo|outlook|hotmail|rediffmail|icloud)$/.test(domain) ? "" : domain;
  const company = free.find((l) => l !== title && COMPANY.test(l))
    ?? free.find((l) => l !== title && ownDomain && letters(l).length > 3 && (ownDomain.includes(letters(l)) || letters(l).includes(ownDomain)))
    ?? "";

  // A name is a few capitalised words: the one the email address spells, or else the largest.
  const mailbox = letters(email.split("@")[0]);
  const spelled = (l: string) => l.split(" ").filter((w) => letters(w).length > 2 && mailbox.includes(letters(w))).length;
  const names = lines.filter((l) =>
    l.text !== title && l.text !== company && !SITE.test(l.text) && !addressLines.includes(l.text) &&
    /^[A-Z][A-Za-z.' -]{2,40}$/.test(l.text) && l.text.split(" ").length <= 4 && /[a-z]{2}|[A-Z]{3}/.test(l.text));
  const full = names.filter((l) => l.text.includes(" "));
  const found = (full.length ? full : names).sort((a, b) => spelled(b.text) - spelled(a.text) || b.size - a.size)[0]?.text ?? "";
  // "PRIYA MEHTA" is saved as "Priya Mehta".
  const name = found === found.toUpperCase() ? found.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()) : found;

  return { name, title, company, phones, email, website, address };
}

/** The back of a card fills in whatever the front did not have. */
export const mergeCards = (first: Card, next: Card): Card => ({
  name: first.name || next.name,
  title: first.title || next.title,
  company: first.company || next.company,
  phones: [...new Set([...first.phones, ...next.phones])],
  email: first.email || next.email,
  website: first.website || next.website,
  address: first.address || next.address,
});
