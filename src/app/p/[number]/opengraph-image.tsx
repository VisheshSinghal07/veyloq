import { notFound } from "next/navigation";
import { getMember } from "@/lib/member";
import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";
import { getTheme } from "@/lib/repository";
import { brandVars, palette } from "@/lib/theme";

export const revalidate = 60;
export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const alt = "Contact card";

export function generateStaticParams() {
  return [];
}

export default async function Image({ params }: { params: Promise<{ number: string }> }) {
  const m = await getMember((await params).number);
  if (!m) notFound();
  const theme = await getTheme(m.accountId);
  const colours = palette(theme);
  const own = brandVars(theme, m.company.colours);
  return ogImage({ monogram: m.monogram, title: m.name, subtitle: m.designation, eyebrow: m.company.name, primary: own?.["--brand"] ?? colours.accent, secondary: own?.["--brand-deep"] ?? colours.tint, background: colours.background, text: colours.text, muted: colours.muted, logoUrl: m.photoUrl, photo: true, font: theme.font });
}
