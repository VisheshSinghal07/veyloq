import { getBusiness } from "@/lib/repository";
import { SITE_URL } from "@/lib/site";
import { buildVCard, noteFrom, vcardResponse } from "@/lib/vcard";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const b = await getBusiness((await params).slug);
  if (!b) return new Response("Not found", { status: 404 });
  // With a designation the saved contact is the person at this company, otherwise the company.
  const person = b.designation ? b.ownerName : undefined;
  const card = await buildVCard({
    name: person ?? b.companyName,
    organisation: b.companyName,
    title: b.designation,
    phone: b.phone,
    whatsapp: b.whatsapp,
    extraNumbers: b.extraNumbers,
    email: b.email,
    url: `${SITE_URL}/${b.slug}`,
    website: b.website,
    links: b.links,
    address: b.address,
    photoUrl: b.logoUrl,
    note: noteFrom(
      b.tagline,
      b.description,
      b.about,
      b.offerings.length > 0 && [`${b.offeringsTitle}:`, ...b.offerings.map((o) => `- ${o.name}`)].join("\n"),
      b.certifications.length > 0 && `Certifications: ${b.certifications.join(", ")}`,
    ),
    isCompany: !person,
  });
  return vcardResponse(card, b.slug);
}
