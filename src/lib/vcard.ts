type Card = {
  name: string;
  organisation?: string;
  title?: string;
  phone?: string;
  whatsapp?: string;
  extraNumbers?: { number: string }[];
  email?: string;
  url?: string;
  website?: string;
  links?: { platform: string; url: string }[];
  address?: string;
  note?: string;
  photoUrl?: string;
  isCompany?: boolean;
};

// vCard 3.0: the version iOS and Android both import reliably.
const escape = (value: string) =>
  value.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");

const digits = (value: string) => value.replace(/[^\d+]/g, "");

// Lines over 75 bytes continue on the next one, which starts with a space.
function fold(line: string) {
  let out = "";
  let size = 0;
  for (const char of line) {
    const bytes = Buffer.byteLength(char);
    if (size + bytes > 75) {
      out += "\r\n ";
      size = 1;
    }
    out += char;
    size += bytes;
  }
  return out;
}

// The picture travels inside the file. Contacts apps read JPEG and PNG, not WebP.
async function photo(url?: string) {
  if (!url) return undefined;
  try {
    const response = await fetch(url);
    const type = /image\/(jpeg|png)/.exec(response.headers.get("content-type") ?? "")?.[1];
    if (!response.ok || !type) return undefined;
    const data = Buffer.from(await response.arrayBuffer());
    // A very large picture makes some phones refuse the whole contact.
    return data.length > 1_000_000 ? undefined : `PHOTO;ENCODING=b;TYPE=${type.toUpperCase()}:${data.toString("base64")}`;
  } catch {
    return undefined;
  }
}

export async function buildVCard(card: Card): Promise<string> {
  const [first = "", ...rest] = card.name.split(" ");
  const addresses = [
    card.website && { label: "Website", url: card.website },
    card.url && { label: "VEYLOQ profile", url: card.url },
    ...(card.links ?? []).map((l) => ({ label: l.platform, url: l.url })),
  ].filter((a) => !!a);
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    card.isCompany ? `N:${escape(card.name)};;;;` : `N:${escape(rest.join(" "))};${escape(first)};;;`,
    `FN:${escape(card.name)}`,
    card.isCompany && "X-ABShowAs:COMPANY",
    card.organisation && `ORG:${escape(card.organisation)}`,
    card.title && `TITLE:${escape(card.title)}`,
    card.phone && `TEL;TYPE=WORK,VOICE:${digits(card.phone)}`,
    card.whatsapp && digits(card.whatsapp) !== digits(card.phone ?? "") && `TEL;TYPE=CELL:${digits(card.whatsapp)}`,
    ...[...new Set((card.extraNumbers ?? []).map((n) => digits(n.number)))]
      .filter((n) => n !== digits(card.phone ?? "") && n !== digits(card.whatsapp ?? ""))
      .map((n) => `TEL;TYPE=CELL:${n}`),
    card.email && `EMAIL;TYPE=WORK:${escape(card.email)}`,
    // The label pair names each address on iPhone; other apps read the URL and ignore the label.
    ...addresses.flatMap((a, i) => [`item${i + 1}.URL:${a.url}`, `item${i + 1}.X-ABLabel:${escape(a.label)}`]),
    card.address && `ADR;TYPE=WORK:;;${escape(card.address)};;;;`,
    card.note && `NOTE:${escape(card.note)}`,
    await photo(card.photoUrl),
    "END:VCARD",
  ];
  return lines.filter((l) => !!l).map((l) => fold(l as string)).join("\r\n") + "\r\n";
}

export const vcardResponse = (body: string, filename: string) =>
  new Response(body, {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}.vcf"`,
    },
  });

/** Parts of a note, blank line between, empty ones left out. */
export const noteFrom = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join("\n\n") || undefined;
