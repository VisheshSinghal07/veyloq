export const revalidate = 60;
import { notFound } from "next/navigation";
import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";
import { getBusiness, getTheme } from "@/lib/repository";
import { brandVars, palette } from "@/lib/theme";

export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const alt = "Company profile";

export function generateStaticParams() {
  return [];
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const b = await getBusiness((await params).slug);
  if (!b) notFound();
  const theme = await getTheme(b.accountId);
  const colours = palette(theme);
  const own = brandVars(theme, b.colours);
  return ogImage({ monogram: b.monogram, title: b.companyName, subtitle: b.tagline, eyebrow: b.industry, primary: own?.["--brand"] ?? colours.accent, secondary: own?.["--brand-deep"] ?? colours.tint, background: colours.background, text: colours.text, muted: colours.muted, logoUrl: b.logoUrl, font: theme.font });
}
