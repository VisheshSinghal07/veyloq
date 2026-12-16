import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MasterView } from "@/components/master-view";
import { TrackView } from "@/components/track-view";
import { getFeaturedBusinesses, getPortfolioTheme, getProfile } from "@/lib/repository";

type Props = { params: Promise<{ handle: string }> };

export const revalidate = 60;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const profile = await getProfile((await params).handle);
  if (!profile) return { title: "Profile not available" };
  const title = `${profile.fullName} | ${profile.groupName}`;
  const url = `/u/${profile.handle}`;
  const description = profile.statement || "Tap to view contact details and companies.";
  return {
    title,
    robots: { index: false, follow: false },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "profile" },
    twitter: { card: "summary_large_image" },
  };
}

export default async function PortfolioPage({ params }: Props) {
  const { handle } = await params;
  const profile = await getProfile(handle);
  if (!profile) notFound();
  return (
    <>
      <MasterView profile={profile} companies={await getFeaturedBusinesses(handle)} theme={await getPortfolioTheme(handle)} />
      <TrackView handle={profile.handle} />
    </>
  );
}
