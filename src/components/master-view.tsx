import { ArrowDown, ArrowUpRight, Download } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ContactList } from "@/components/contact-list";
import { Dock } from "@/components/dock";
import { Intro } from "@/components/intro";
import { Mark } from "@/components/mark";
import { RememberPortfolio } from "@/components/portfolio-link";
import { SampleNotice } from "@/components/sample-notice";
import { Section } from "@/components/section";
import { SaveProfile } from "@/components/save-profile";
import { ShareButton, type ShareTarget } from "@/components/share";
import { ShareDetails } from "@/components/share-details";
import { TrackTaps } from "@/components/track-taps";
import { ThemeStyle } from "@/components/theme-style";
import { hostLabel } from "@/lib/links";
import { initials } from "@/lib/mapping";
import { brandVars, type Theme } from "@/lib/theme";
import type { Business, Profile } from "@/lib/types";

type Props = { profile: Profile; companies: Business[]; theme: Theme; companyHref?: (slug: string) => string };

export function MasterView({ profile, companies, theme, companyHref = (slug) => `/${slug}` }: Props) {
  const monogram = initials(profile.fullName);
  const path = `/u/${profile.handle}`;
  const targets: ShareTarget[] = [
    { label: "My business profile", path, title: profile.fullName, note: profile.designation || profile.groupName },
    { label: "All businesses", path: `${path}#companies`, title: profile.groupName, note: "All businesses" },
    ...companies.map((c) => ({ label: c.companyName, path: `/${c.slug}`, title: c.companyName, note: c.tagline || c.industry || undefined })),
  ];

  return (
    <>
      <ThemeStyle theme={theme} />
      {theme.intro && <Intro monogram={monogram} name={profile.fullName} />}
      <RememberPortfolio path={path} />
      <div className="ambient" />

      <header className="shell flex items-center justify-between py-5">
        <span className="flex items-center gap-3">
          <Mark monogram={monogram} name={profile.fullName} size={40} />
          <span className="text-xs font-semibold tracking-[0.24em] uppercase">{profile.groupName}</span>
        </span>
        <ShareButton targets={targets} />
      </header>

      <main>
        <section className="shell grid items-center gap-14 pt-10 pb-16 lg:min-h-[78dvh] lg:grid-cols-[1.15fr_1fr] lg:pt-4">
          <div>
            <p className="eyebrow">{profile.designation}</p>
            <h1 className="mt-5 text-[clamp(3rem,11vw,5.5rem)] leading-[0.98]">{profile.headline}</h1>
            <p className="mt-6 font-display text-2xl text-champagne">{profile.fullName}</p>
            <p className="mt-2 max-w-md leading-relaxed text-silver">{profile.statement}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#companies" className="btn btn-primary">Explore the companies <ArrowDown size={16} /></a>
              <a href={`${path}/contact.vcf`} className="btn"><Download size={16} /> Save contact</a>
              <SaveProfile number={profile.handle} />
            </div>
          </div>

          <div className="orbit">
            <div className="orbit-ring inset-[8%]" />
            <div className="orbit-ring inset-[24%]" />
            <div className="absolute inset-[29%] grid place-items-center overflow-hidden rounded-full border border-gold/40 bg-midnight/60">
              {profile.photoUrl ? (
                <Image src={profile.photoUrl} alt={profile.fullName} fill sizes="200px" className="object-cover" priority />
              ) : (
                <span className="font-display text-6xl text-champagne">{monogram}</span>
              )}
            </div>
            <div className="orbit-track">
              {companies.map((company, i) => {
                const angle = (i / companies.length) * 2 * Math.PI - Math.PI / 2;
                return (
                  <Link
                    key={company.slug}
                    href={companyHref(company.slug)}
                    className="orbit-node"
                    style={{
                      left: `${(50 + 50 * Math.cos(angle)).toFixed(2)}%`,
                      top: `${(50 + 50 * Math.sin(angle)).toFixed(2)}%`,
                      ...brandVars(theme, company.colours),
                    } as React.CSSProperties}
                  >
                    <span className="block">
                      <Mark monogram={company.monogram} name={company.companyName} logoUrl={company.logoUrl} />
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <Section id="companies" eyebrow="The portfolio" title="Distinct companies, one standard">
          <ul className="grid gap-5 md:grid-cols-6">
            {companies.map((company, i) => (
              <li
                key={company.slug}
                data-reveal
                // Two wide cards, then rows of three.
                className={i < 2 ? "md:col-span-3" : "md:col-span-3 lg:col-span-2"}
                style={{ "--delay": `${(i % 3) * 90}ms`, ...brandVars(theme, company.colours) } as React.CSSProperties}
              >
                <article className="card flex h-full min-h-72 flex-col p-7">
                  <div className="flex items-start justify-between gap-4">
                    <Mark monogram={company.monogram} name={company.companyName} logoUrl={company.logoUrl} />
                    <p className="eyebrow text-right">{company.industry}</p>
                  </div>
                  <h3 className="mt-8 text-3xl">{company.companyName}</h3>
                  {company.designation && <p className="mt-2 text-xs font-semibold tracking-wide text-(--brand)">{company.designation}</p>}
                  <p className="mt-2 mb-7 text-sm leading-relaxed text-silver">{company.description}</p>
                  <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-3">
                    <Link href={companyHref(company.slug)} className="btn btn-primary">
                      Explore company <ArrowUpRight size={16} />
                    </Link>
                    {company.website && (
                      <a href={company.website} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-silver hover:text-pearl">
                        {hostLabel(company.website)}
                      </a>
                    )}
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </Section>

        {(profile.background || profile.interests.length > 0 || profile.achievements.length > 0) && (
        <Section eyebrow="The group" title="Built patiently, run properly">
          <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr]">
            <div data-reveal>
              <p className="max-w-xl text-lg leading-relaxed text-silver">{profile.background}</p>
              <ul className="mt-8 flex flex-wrap gap-2">
                {profile.interests.map((interest) => (
                  <li key={interest} className="rounded-full border border-white/12 px-4 py-2 text-xs text-silver">{interest}</li>
                ))}
              </ul>
            </div>
            {profile.achievements.length > 0 && (
            <dl className="panel grid grid-cols-3 divide-x divide-white/8 self-start" data-reveal>
              {profile.achievements.map((item) => (
                <div key={item.label} className="flex flex-col-reverse justify-end px-3 py-7 text-center">
                  <dt className="mt-2 text-[0.7rem] leading-tight text-silver">{item.label}</dt>
                  <dd className="font-display text-4xl text-champagne">{item.value}</dd>
                </div>
              ))}
            </dl>
            )}
          </div>
        </Section>
        )}

        <Section id="contact" eyebrow="Contact" title="Let us talk">
          <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
            <div data-reveal>
              <ContactList
                phone={profile.phone}
                whatsapp={profile.whatsapp}
                email={profile.email}
                address={profile.officeAddress}
                links={profile.linkedinUrl ? [{ platform: "LinkedIn", url: profile.linkedinUrl }] : []}
              />
            </div>
            <div className="panel grid content-start gap-3 self-start p-6" data-reveal>
              <p className="font-display text-2xl">{profile.fullName}</p>
              <p className="mb-3 text-sm text-silver">{profile.designation}</p>
              <a href={`${path}/contact.vcf`} className="btn btn-primary"><Download size={16} /> Save contact (vCard)</a>
              <ShareButton targets={targets}>Share this profile</ShareButton>
            </div>
            <ShareDetails number={profile.handle} to={profile.fullName} />
          </div>
        </Section>
      </main>

      <SampleNotice />
      <TrackTaps number={profile.handle} />
      <Dock phone={profile.phone} whatsapp={profile.whatsapp} email={profile.email} targets={targets} />
    </>
  );
}
