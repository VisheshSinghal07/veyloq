import { notFound } from "next/navigation";
import { initials } from "@/lib/mapping";
import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";
import { getPortfolioTheme, getProfile } from "@/lib/repository";
import { palette } from "@/lib/theme";

export const revalidate = 60;
export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const alt = "Business profile";

export default async function Image({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const p = await getProfile(handle);
  if (!p) notFound();
  const theme = await getPortfolioTheme(handle);
  const colours = palette(theme);
  return ogImage({ monogram: initials(p.fullName), title: p.fullName, subtitle: p.headline, eyebrow: p.groupName, primary: colours.accent, secondary: colours.tint, background: colours.background, text: colours.text, muted: colours.muted, logoUrl: p.photoUrl, photo: true, font: theme.font });
}
