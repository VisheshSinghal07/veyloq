import { Download, Mail, MessageCircle, Phone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ContactList } from "@/components/contact-list";
import { Dock } from "@/components/dock";
import { Mark } from "@/components/mark";
import { SampleNotice } from "@/components/sample-notice";
import { SaveProfile } from "@/components/save-profile";
import { ShareButton, type ShareTarget } from "@/components/share";
import { ShareDetails } from "@/components/share-details";
import { ThemeStyle } from "@/components/theme-style";
import { TrackTaps } from "@/components/track-taps";
import { TrackView } from "@/components/track-view";
import { isDemo } from "@/lib/demo";
import { mailHref, telHref, whatsappHref } from "@/lib/links";
import { getMember } from "@/lib/member";
import { getTheme } from "@/lib/repository";
import { brandVars } from "@/lib/theme";

type Props = { params: Promise<{ number: string }> };

export const revalidate = 60;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const member = await getMember((await params).number);
  if (!member) return { title: "Profile not available" };
  const title = `${member.name} | ${member.company.name}`;
  const description = member.designation || "Tap to view contact details.";
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: { title, description, url: `/p/${member.number}`, siteName: member.company.name, type: "profile" },
    twitter: { card: "summary_large_image" },
  };
}

export default async function MemberPage({ params }: Props) {
  const member = await getMember((await params).number);
  if (!member) notFound();
  const theme = await getTheme(member.accountId);
  const { company } = member;
  const path = `/p/${member.number}`;
  const targets: ShareTarget[] = [{ label: member.name, path, title: `${member.name} · ${company.name}`, note: member.designation || undefined }];

  return (
    <div style={brandVars(theme, company.colours) as React.CSSProperties | undefined}>
      <ThemeStyle theme={theme} />
      <div className="ambient" />
      <main className="shell max-w-2xl pt-5">
        <div className="flex justify-end"><ShareButton targets={targets} /></div>
        <div className="flex flex-col items-center pt-10 pb-12 text-center">
          <div className="halo">
            <Mark monogram={member.monogram} name={member.name} logoUrl={member.photoUrl} size={148} photo />
          </div>
          <h1 className="mt-8 text-4xl md:text-5xl">{member.name}</h1>
          {member.designation && <p className="eyebrow mt-4">{member.designation}</p>}
          <div className="hairline mt-6 w-40" />
          <Link href={`/${company.slug}`} className="panel mt-6 inline-flex items-center gap-3 py-2 pr-5 pl-2 text-sm font-semibold">
            <Mark monogram={company.monogram} name={company.name} logoUrl={company.logoUrl} size={36} />
            {company.name}
          </Link>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {member.whatsapp && (
              <a className="btn btn-primary" target="_blank" rel="noopener noreferrer" href={whatsappHref(member.whatsapp, `Hello ${member.name}, I would like to know more.`)}>
                <MessageCircle size={16} /> WhatsApp
              </a>
            )}
            {member.phone && <a className="btn" href={telHref(member.phone)}><Phone size={16} /> Call</a>}
            {member.email && <a className="btn" href={mailHref(member.email)}><Mail size={16} /> Email</a>}
            <a className="btn" href={`${path}/contact.vcf`}><Download size={16} /> Save contact</a>
            <SaveProfile number={member.number} />
          </div>
        </div>
        <ContactList
          phone={member.phone}
          whatsapp={member.whatsapp}
          email={member.email}
          website={company.website}
          address={company.address}
          mapsUrl={company.mapsUrl}
          links={member.linkedinUrl ? [{ platform: "LinkedIn", url: member.linkedinUrl }] : []}
        />
        <ShareDetails number={member.number} to={member.name} />
      </main>
      <SampleNotice demo={isDemo(member.number)} />
      <TrackTaps number={member.number} />
      <TrackView member={member.number} />
      <Dock phone={member.phone} whatsapp={member.whatsapp} email={member.email} targets={targets} />
    </div>
  );
}
