import { Award, Download, FileText, Globe, MessageCircle, Phone, Share2 } from "lucide-react";
import Image from "next/image";
import { ContactList } from "@/components/contact-list";
import { Dock } from "@/components/dock";
import { Gallery } from "@/components/gallery";
import { Mark } from "@/components/mark";
import { BackToPortfolio } from "@/components/portfolio-link";
import { SampleNotice } from "@/components/sample-notice";
import { SaveProfile } from "@/components/save-profile";
import { Section } from "@/components/section";
import { ShareButton, type ShareTarget } from "@/components/share";
import { ShareDetails } from "@/components/share-details";
import { TrackTaps } from "@/components/track-taps";
import { ThemeStyle } from "@/components/theme-style";
import { isDemo } from "@/lib/demo";
import { telHref, whatsappHref } from "@/lib/links";
import { initials } from "@/lib/mapping";
import { brandVars, type Theme } from "@/lib/theme";
import type { Business, DocumentType } from "@/lib/types";

const documentLabels: Record<DocumentType, string> = {
  catalogue: "Catalogue",
  brochure: "Brochure",
  company_profile: "Company profile",
  certification: "Certification",
  other: "Document",
};

export function CompanyView({ business, theme }: { business: Business; theme: Theme }) {

  const path = `/${business.slug}`;
  const targets: ShareTarget[] = [
    { label: business.companyName, path, title: business.companyName, note: business.tagline || business.industry || undefined },
    ...business.documents.map((d) => ({ label: d.name, path: d.url, title: `${business.companyName}: ${d.name}` })),
  ];
  const style = brandVars(theme, business.colours) as React.CSSProperties | undefined;
  const hasAbout = Boolean(business.description || business.about || business.highlights.length);

  return (
    <div style={style}>
      <ThemeStyle theme={theme} />
      <div className="ambient" />

      <section>
        <div className="cover" style={business.bannerUrl ? { backgroundImage: `url("${business.bannerUrl}")` } : undefined}>
          {!business.bannerUrl && <div className="banner" />}
          <header className="shell flex items-center justify-between py-5">
            <BackToPortfolio />
            <span className="ml-auto"><ShareButton targets={targets} /></span>
          </header>
        </div>
        <div className="shell @container relative pb-14 md:pb-20">
          <div className="logo-plate">
            {business.logoUrl
              ? <Image src={business.logoUrl} alt={`${business.companyName} logo`} width={480} height={240} priority />
              : <span aria-hidden>{business.monogram}</span>}
          </div>
          {business.industry && <p className="eyebrow mt-8">{business.industry}</p>}
          <h1 className="company-name mt-4" style={{ "--chars": business.companyName.length } as React.CSSProperties}>{business.companyName}</h1>
          {business.tagline && <p className="mt-4 font-display text-xl text-silver italic md:text-2xl">{business.tagline}</p>}
          {business.designation && (
            <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="size-1.5 flex-none rotate-45 bg-(--brand)" />
              {business.ownerName && <span className="font-semibold">{business.ownerName}</span>}
              <span className="text-silver">{business.designation}</span>
            </p>
          )}
          <div className="hero-actions mt-9 flex flex-wrap gap-3">
            {business.whatsapp && (
              <a className="btn btn-primary" target="_blank" rel="noopener noreferrer" href={whatsappHref(business.whatsapp, `Hello ${business.companyName}, I would like to know more.`)}>
                <MessageCircle size={16} /> WhatsApp now
              </a>
            )}
            {business.phone && (<a className="btn" href={telHref(business.phone)}><Phone size={16} /> Call</a>)}
            {business.website && (<a className="btn" data-tap="website" href={business.website} target="_blank" rel="noopener noreferrer"><Globe size={16} /> Website</a>)}
            <a className="btn" href={`${path}/contact.vcf`}><Download size={16} /> Save contact</a>
            <SaveProfile number={business.slug} />
          </div>
        </div>
      </section>

      <main>
        {hasAbout && (
          <Section eyebrow="About" title={business.description || "Who we are"}>
            <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr]">
              {business.about && <p className="max-w-xl text-lg leading-relaxed text-silver" data-reveal>{business.about}</p>}
              {business.highlights.length > 0 && (
                <ul className="panel divide-y divide-white/8 self-start" data-reveal>
                  {business.highlights.map((highlight) => (
                    <li key={highlight} className="flex items-center gap-4 p-4 text-sm">
                      <span className="size-1.5 flex-none rotate-45 bg-(--brand)" />
                      {highlight}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Section>
        )}

        {business.offerings.length > 0 && (
          <Section eyebrow="Offerings" title={business.offeringsTitle}>
            <ul className="grid gap-4 md:grid-cols-3">
              {business.offerings.map((offering, i) => (
                <li key={offering.name} className="card p-7" data-reveal style={{ "--delay": `${(i % 3) * 90}ms` } as React.CSSProperties}>
                  {offering.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={offering.imageUrl} alt={offering.name} loading="lazy" className="-mx-7 -mt-7 aspect-[4/3] w-[calc(100%+3.5rem)] max-w-none object-cover" />
                  ) : (
                    <p className="font-display text-lg text-(--brand)">{String(i + 1).padStart(2, "0")}</p>
                  )}
                  <h3 className="mt-6 text-2xl">{offering.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-silver">{offering.description}</p>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {business.gallery.length > 0 && (
          <Section eyebrow="Gallery" title="Take a look">
            <Gallery photos={business.gallery} name={business.companyName} />
          </Section>
        )}

        {business.team.length > 0 && (
          <Section eyebrow="Team" title="The people you will meet">
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
              {business.team.map((person, i) => (
                <li key={person.number} data-reveal style={{ "--delay": `${(i % 4) * 80}ms` } as React.CSSProperties}>
                  <a href={`/p/${person.number}`} className="card person">
                    <Mark monogram={initials(person.name)} name={person.name} logoUrl={person.photoUrl} size={104} photo />
                    <span className="mt-6 block font-display text-lg leading-tight text-balance">{person.name}</span>
                    {person.designation && <span className="mt-2 block text-[0.65rem] font-semibold tracking-[0.22em] text-(--brand) uppercase">{person.designation}</span>}
                  </a>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {business.documents.length > 0 && (
          <Section eyebrow="Downloads" title="Take it with you">
            <ul className="grid gap-4 md:grid-cols-2">
              {business.documents.map((doc) => (
                <li key={doc.url} className="panel flex items-center gap-3 p-5" data-reveal>
                  <FileText size={24} className="flex-none text-(--brand)" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{doc.name}</span>
                    <span className="text-xs text-silver">{documentLabels[doc.type]} · PDF</span>
                  </span>
                  <ShareButton targets={[{ label: doc.name, path: doc.url, title: `${business.companyName}: ${doc.name}` }]} className="btn !w-12 flex-none !px-0" label={`Share ${doc.name}`}>
                    <Share2 size={16} />
                  </ShareButton>
                  <a href={doc.url.startsWith("/files/") ? `${doc.url}?download=1` : doc.url} download className="btn btn-primary !w-12 flex-none !px-0" aria-label={`Download ${doc.name}`}>
                    <Download size={16} />
                  </a>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {business.certifications.length > 0 && (
          <Section eyebrow="Certifications" title="Held to account">
            <ul className="flex flex-wrap gap-3">
              {business.certifications.map((item) => (
                <li key={item} className="panel flex items-center gap-3 px-5 py-4 text-sm" data-reveal>
                  <Award size={18} className="text-(--brand)" /> {item}
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section id="contact" eyebrow="Contact" title={`Speak to ${business.companyName}`}>
          <div className="max-w-2xl" data-reveal>
            <ContactList
              phone={business.phone}
              whatsapp={business.whatsapp}
              extraNumbers={business.extraNumbers}
              email={business.email}
              website={business.website}
              address={business.address}
              mapsUrl={business.mapsUrl}
              links={business.links}
            />
            <div className="mt-5 flex flex-wrap gap-3">
              <a href={`${path}/contact.vcf`} className="btn btn-primary"><Download size={16} /> Save contact</a>
              <ShareButton targets={targets}>Share company profile</ShareButton>
            </div>
            <ShareDetails number={business.slug} to={business.companyName} />
          </div>
        </Section>
      </main>

      <SampleNotice demo={isDemo(business.slug)} />
      <TrackTaps number={business.slug} />
      <Dock phone={business.phone} whatsapp={business.whatsapp} email={business.email} targets={targets} />
    </div>
  );
}
