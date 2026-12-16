// Sorts the text read from a business card into fields. A best guess: the person checks it before saving.
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const SITE = /\b(?:https?:\/\/|www\.)[^\s,]+|\b[a-z0-9-]+\.(?:com|in|co\.in|net|org|io)\b/i;
const PHONE = /\+?\(?\d[\d\s().-]{6,}\d/g;
const COMPANY = /\b(pvt|private|ltd|limited|llp|inc|company|group|industries|enterprises?|traders|solutions|services|logistics|foods|motors|associates)\b/i;
const ROLE = /\b(founder|director|manager|ceo|cto|cfo|coo|owner|partner|president|executive|head|engineer|consultant|proprietor|officer)\b/i;

/** One line as the reader saw it. `size` is how tall its letters are; `sure` is its confidence out of 100. */
export type CardLine = { words: { text: string; sure: number }[]; size: number };

export function parseCard(read: CardLine[]) {
  // Logos, borders and shadows come out as short, doubtful scraps: leave them out.
  const lines = read
    .map((line) => {
      // The reader sometimes doubts one good word in a clear line, so a clear line is kept whole.
      const clear = line.words.reduce((sum, w) => sum + w.sure, 0) / line.words.length >= 65;
      return {
        size: line.size,
        text: line.words.filter((w) => clear || w.sure >= 45 || /[@\d]|www\./i.test(w.text)).map((w) => w.text)
          .filter((t) => /[A-Za-z&+]|\d\d/.test(t)).join(" ")
          .replace(/^[^A-Za-z0-9+(]+|[^A-Za-z0-9.)]+$/g, "").trim(),
      };
    })
    .filter((l) => /[A-Za-z0-9]{2}/.test(l.text));
  const texts = lines.map((l) => l.text);

  const email = (texts.join("\n").replace(/ ?@ ?/g, "@").match(EMAIL)?.[0] ?? "").toLowerCase();
  const phones = texts
    .filter((l) => !l.includes("@"))
    .flatMap((line) => line.match(PHONE) ?? [])
    // "+91" is often read as "491".
    .map((p) => p.trim().replace(/^491(?=[ -]?\d{5}[ -]?\d{5}$)/, "+91"))
    .filter((p) => { const digits = p.replace(/\D/g, "").length; return digits >= 8 && digits <= 13; });
  const website = texts.filter((l) => !l.includes("@")).map((l) => l.match(SITE)?.[0]).find(Boolean) ?? "";
  const role = texts.find((l) => ROLE.test(l)) ?? "";
  const company = texts.find((l) => l !== role && COMPANY.test(l) && !l.includes("@") && !SITE.test(l)) ?? "";

  // A name is a few capitalised words, and usually the largest of them on the card.
  const names = lines.filter((l) =>
    l.text !== role && l.text !== company && !SITE.test(l.text) &&
    /^[A-Z][A-Za-z.' -]{2,40}$/.test(l.text) && l.text.split(" ").length <= 4 && /[a-z]{2}|[A-Z]{3}/.test(l.text));
  const full = names.filter((l) => l.text.includes(" "));
  const name = (full.length ? full : names).sort((a, b) => b.size - a.size)[0]?.text ?? "";

  return {
    name,
    phone: phones[0] ?? "",
    email,
    note: [role, company, website, ...phones.slice(1)].filter(Boolean).join(" · ").slice(0, 500),
  };
}
