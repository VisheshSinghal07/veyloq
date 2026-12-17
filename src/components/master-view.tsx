import { Diamond, ArrowDown, ArrowUpRight, Download, Link2, Mail, MessageCircle, Phone } from "lucide-react";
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
import { isDemo } from "@/lib/demo";
import { mailHref, telHref, whatsappHref } from "@/lib/links";
import { initials } from "@/lib/mapping";
import { brandVars, type Theme } from "@/lib/theme";
import type { Business, Profile } from "@/lib/types";

type Props = { profile: Profile; companies: Business[]; theme: Theme; companyHref?: (slug: string) => string };

const Credit = () => (
  <Link href="/" className="flex min-h-11 flex-none items-center gap-2.5" aria-label="Created by VEYLOQ">
    <Diamond size={20} className="flex-none text-gold" aria-hidden />
    <span className="grid leading-none">
      <span className="text-[0.55rem] font-medium tracking-[0.2em] text-silver uppercase">Created by</span>
      <span className="mt-1 text-sm font-bold tracking-[0.26em]">VEYLOQ</span>
    </span>
  </Link>
);

export function MasterView({ profile, companies, theme, companyHref = (slug) => `/${slug}` }: Props) {
  const monogram = initials(profile.fullName);
  const firstName = profile.fullName.split(" ")[0];
  // The group is left out when the designation or the name already says it.
  const group = [profile.designation, profile.fullName].some((text) => text.includes(profile.groupName)) ? "" : profile.groupName;
  const role = [profile.designation, group].filter(Boolean).join(" · ");
  const reach = [
    profile.phone && { label: "Call", icon: Phone, href: telHref(profile.phone) },
    profile.whatsapp && { label: "WhatsApp", icon: MessageCircle, href: whatsappHref(profile.whatsapp) },
    profile.email && { label: "Email", icon: Mail, href: mailHref(profile.email) },
    profile.linkedinUrl && { label: "LinkedIn", icon: Link2, href: profile.linkedinUrl },
  ].filter((item) => !!item);
  const hasContact = reach.length > 0 || Boolean(profile.officeAddress) || Boolean(profile.extraNumbers?.length);
  const single = companies.length === 1;
  const path = `/u/${profile.handle}`;
  const targets: ShareTarget[] = [
    { label: "My business profile", path, title: profile.fullName, note: profile.designation || profile.groupName },
    { label: "All businesses", path: `${path}#companies`, title: profile.groupName, note: "All businesses" },
    ...companies.map((c) => ({ label: c.companyName, path: `/${c.slug}`, title: c.companyName, note: c.tagline || c.industry || undefined })),
  ];

  return (
    <>
      <ThemeStyle theme={theme} />
      {theme.intro && (
        <Intro name={profile.fullName} role={profile.designation} photoUrl={profile.photoUrl}
          group={profile.group && { name: profile.groupName, logoUrl: profile.group.logoUrl }} />
      )}
      <RememberPortfolio path={path} />
      <div className="ambient" />

      <header className="shell flex items-center justify-between py-5">
        {profile.group ? (
          <span className="flex min-w-0 items-center gap-3">
            <Mark monogram={initials(profile.groupName)} name={profile.groupName} logoUrl={profile.group.logoUrl} size={40} />
            <span className="truncate text-xs font-semibold tracking-[0.24em] uppercase">{profile.groupName}</span>
          </span>
        ) : (
          <Credit />
        )}
        <ShareButton targets={targets} />
      </header>

      <main>
        <section className="shell hero">
          <div className="portrait">
            {profile.photoUrl ? (
              <Image src={profile.photoUrl} alt={profile.fullName} fill sizes="(min-width: 1024px) 24rem, 80vw" className="object-cover" priority />
            ) : (
              <span className="portrait-monogram" aria-hidden>{monogram}</span>
            )}
          </div>

          <div className="hero-copy">
            {role && <p className="eyebrow">{role}</p>}
            <h1 className="mt-4 text-[clamp(2.75rem,8vw,5rem)] leading-[1] break-words">{profile.fullName}</h1>
            {profile.headline && <p className="mt-5 font-display text-xl leading-snug text-champagne md:text-2xl">{profile.headline}</p>}
            {profile.statement && <p className="mt-4 max-w-xl leading-relaxed text-silver">{profile.statement}</p>}

            {profile.achievements.length > 0 && (
              <dl className="figures">
                {profile.achievements.map((item) => (
                  <div key={item.label}>
                    <dt>{item.label}</dt>
                    <dd>{item.value}</dd>
                  </div>
                ))}
              </dl>
            )}

            <div className="hero-actions mt-8 flex w-full flex-wrap gap-3">
              <a href={`${path}/contact.vcf`} className="btn btn-primary"><Download size={16} /> Save contact</a>
              <SaveProfile number={profile.handle} />
              {companies.length > 0 && (
                <a href="#companies" className="btn">{single ? "See my company" : "See my companies"} <ArrowDown size={16} /></a>
              )}
            </div>

            {reach.length > 0 && (
              <ul className="reach" aria-label="Get in touch">
                {reach.map(({ label, icon: Icon, href }) => (
                  <li key={label}>
                    <a href={href} aria-label={label} title={label} {...(href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}>
                      <Icon size={18} />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {companies.length > 0 && (
          <Section id="companies" eyebrow="Portfolio" title={single ? "My company" : "My companies"}>
            <ul className={single ? "grid gap-5" : companies.length === 2 ? "grid gap-5 md:grid-cols-2" : "grid gap-5 md:grid-cols-2 lg:grid-cols-3"}>
              {companies.map((company, i) => (
                <li
                  key={company.slug}
                  data-reveal
                  style={{ "--delay": `${(i % 3) * 90}ms`, ...brandVars(theme, company.colours) } as React.CSSProperties}
                >
                  <Link href={companyHref(company.slug)} className={single ? "card venture venture-wide" : "card venture"}>
                    <span className="venture-cover" style={company.bannerUrl ? { backgroundImage: `url("${company.bannerUrl}")` } : undefined}>
                      {!company.bannerUrl && (company.logoUrl
                        ? <Image className="venture-logo" src={company.logoUrl} alt={`${company.companyName} logo`} width={480} height={320} />
                        : <span aria-hidden>{company.monogram}</span>)}
                    </span>
                    <span className="venture-body">
                      {company.bannerUrl && (
                        <Mark monogram={company.monogram} name={company.companyName} logoUrl={company.logoUrl} size={64} />
                      )}
                      {company.industry && <span className="eyebrow mt-5">{company.industry}</span>}
                      <span className="mt-3 font-display text-2xl leading-tight break-words md:text-3xl">{company.companyName}</span>
                      {company.designation && <span className="mt-2 text-xs font-semibold tracking-wide text-(--brand)">{company.designation}</span>}
                      {(company.description || company.tagline) && (
                        <span className="mt-3 line-clamp-3 text-sm leading-relaxed text-silver">{company.description || company.tagline}</span>
                      )}
                      <span className="mt-auto flex items-center gap-2 pt-6 text-sm font-semibold text-(--brand)">
                        View company <ArrowUpRight size={16} />
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {(profile.background || profile.interests.length > 0) && (
          <Section eyebrow="About" title={`About ${firstName}`}>
            <div data-reveal>
              {profile.background && <p className="max-w-2xl text-lg leading-relaxed whitespace-pre-line text-silver">{profile.background}</p>}
              {profile.interests.length > 0 && (
                <ul className="mt-8 flex flex-wrap gap-2">
                  {profile.interests.map((interest) => (
                    <li key={interest} className="rounded-full border border-white/12 px-4 py-2 text-xs text-silver">{interest}</li>
                  ))}
                </ul>
              )}
            </div>
          </Section>
        )}

        <Section id="contact" eyebrow="Contact" title="Let us talk">
          <div className={hasContact ? "grid items-start gap-6 lg:grid-cols-[1.3fr_1fr]" : "grid max-w-xl gap-6"}>
            {hasContact && (
              <div data-reveal>
                <ContactList
                  phone={profile.phone}
                  whatsapp={profile.whatsapp}
                  extraNumbers={profile.extraNumbers}
                  email={profile.email}
                  address={profile.officeAddress}
                  links={profile.linkedinUrl ? [{ platform: "LinkedIn", url: profile.linkedinUrl }] : []}
                />
              </div>
            )}
            <div className="grid gap-4">
              <div className="panel grid content-start gap-3 p-6" data-reveal>
                <p className="font-display text-2xl">{profile.fullName}</p>
                {profile.designation && <p className="text-sm text-silver">{profile.designation}</p>}
                <a href={`${path}/contact.vcf`} className="btn btn-primary mt-3"><Download size={16} /> Save contact (vCard)</a>
                <ShareButton targets={targets}>Share this profile</ShareButton>
              </div>
              <ShareDetails number={profile.handle} to={profile.fullName} />
            </div>
          </div>
        </Section>
      </main>

      {/* Without a group the credit is already at the top. */}
      {profile.group && <footer className="shell flex justify-center pt-4 pb-10"><Credit /></footer>}

      <SampleNotice demo={isDemo(profile.handle)} />
      <TrackTaps number={profile.handle} />
      <Dock phone={profile.phone} whatsapp={profile.whatsapp} email={profile.email} targets={targets} />
    </>
  );
}
