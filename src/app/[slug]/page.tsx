import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CompanyView } from "@/components/company-view";
import { TrackView } from "@/components/track-view";
import { getBusiness, getTheme } from "@/lib/repository";

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 60;

// Pages are built on first visit, never listed ahead of time.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const business = await getBusiness((await params).slug);
  if (!business) return { title: "Profile not available" };
  const title = [business.companyName, business.tagline].filter(Boolean).join(" | ");
  const description = business.description || "Tap to view contact details, services and more.";
  return {
    title,
    robots: { index: false, follow: false },
    description,
    alternates: { canonical: `/${business.slug}` },
    openGraph: { title, description, url: `/${business.slug}`, siteName: business.companyName, type: "website" },
    twitter: { card: "summary_large_image" },
  };
}

export default async function CompanyPage({ params }: Props) {
  const business = await getBusiness((await params).slug);
  if (!business) notFound();
  return (
    <>
      <CompanyView business={business} theme={await getTheme(business.accountId)} />
      <TrackView slug={business.slug} />
    </>
  );
}
