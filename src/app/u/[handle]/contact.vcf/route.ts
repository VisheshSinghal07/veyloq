import { getFeaturedBusinesses, getProfile } from "@/lib/repository";
import { SITE_URL } from "@/lib/site";
import { buildVCard, noteFrom, vcardResponse } from "@/lib/vcard";

export async function GET(_request: Request, { params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const p = await getProfile(handle);
  if (!p) return new Response("Not found", { status: 404 });
  const companies = await getFeaturedBusinesses(handle);
  const card = await buildVCard({
    name: p.fullName,
    organisation: p.groupName,
    title: p.designation,
    phone: p.phone,
    whatsapp: p.whatsapp,
    extraNumbers: p.extraNumbers,
    email: p.email,
    url: `${SITE_URL}/u/${p.handle}`,
    links: p.linkedinUrl ? [{ platform: "LinkedIn", url: p.linkedinUrl }] : [],
    address: p.officeAddress,
    photoUrl: p.photoUrl,
    note: noteFrom(
      p.headline,
      p.statement,
      p.background,
      p.interests.length > 0 && `Interests: ${p.interests.join(", ")}`,
      p.achievements.length > 0 && p.achievements.map((a) => `${a.value} ${a.label}`).join(", "),
      companies.length > 0 && ["Companies:", ...companies.map((c) =>
        `- ${c.companyName}${c.designation ? ` (${c.designation})` : ""}: ${SITE_URL}/${c.slug}`)].join("\n"),
    ),
  });
  return vcardResponse(card, p.handle);
}
