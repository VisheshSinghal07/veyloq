import { getMember } from "@/lib/member";
import { SITE_URL } from "@/lib/site";
import { buildVCard, vcardResponse } from "@/lib/vcard";

export async function GET(_request: Request, { params }: { params: Promise<{ number: string }> }) {
  const m = await getMember((await params).number);
  if (!m) return new Response("Not found", { status: 404 });
  const card = await buildVCard({
    name: m.name,
    organisation: m.company.name,
    title: m.designation || undefined,
    phone: m.phone,
    whatsapp: m.whatsapp,
    email: m.email,
    url: `${SITE_URL}/p/${m.number}`,
    website: m.company.website,
    links: m.linkedinUrl ? [{ platform: "LinkedIn", url: m.linkedinUrl }] : [],
    address: m.company.address,
    photoUrl: m.photoUrl,
    isCompany: false,
  });
  return vcardResponse(card, m.number);
}
