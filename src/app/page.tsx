import { LegalLinks } from "@/components/legal";
import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Connections } from "@/components/landing/connections";
import { Frame } from "@/components/landing/frame";
import { Details, Questions, Watch } from "@/components/landing/showcase";
import { ScrollScenes } from "@/components/landing/scroll-scenes";

const title = "VEYLOQ | Beyond a Business Card";
const description = "One Identity. Infinite Connections. A smarter way to present, connect and grow.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "/", type: "website" },
  twitter: { card: "summary_large_image" },
};

const features = [
  ["One link, every company", "Your profile shows each business with its own logo, colours and story. One link to send instead of a stack of cards."],
  ["Or just one company", "Every company has its own page and address. A client sees that business only, with nothing else in the way."],
  ["Made for sharing", "WhatsApp, email, copy, a downloadable QR code and a contact card people can save straight to their phone."],
  ["You stay in control", "Edit details, upload catalogues and brochures, preview, then publish. Drafts stay private until you say so."],
];

const steps = [
  ["Register", "Create your login and get your own private link."],
  ["Add your companies", "Fill in each one, upload its logo and documents, and check the preview."],
  ["Publish and share", "Send the link or print the QR code. Update the page any time without changing the link."],
];

export default function Home() {
  return (
    <Frame sections>
      <ScrollScenes />
      <div className="lp-progress" data-scene="page" aria-hidden />
      <main>
        <section className="lp-wrap lp-hero" data-scene="hero">
          <div className="lp-title-wrap">
            <p className="lp-kicker mb-5">Beyond a business card.</p>
            <h1 className="lp-title">
              <span>One identity</span>
              <span>infinite</span>
              <span>connections</span>
              <i className="lp-bizcard" aria-hidden>
                <i>
                  <b />
                  <em>VEYLOQ</em>
                  <u />
                  <u />
                  <small>One identity · One link</small>
                </i>
              </i>
            </h1>
          </div>
          <div className="lp-side">
            <div className="lp-card">
              <p className="lp-code" aria-hidden>
                {"// PROFILE: LIVE"}<br />{"// COMPANIES: MANY"}<br />{"// LINK: ONE"}
              </p>
              <p className="mt-6 mb-3 text-lg leading-relaxed font-bold">
                A smarter way to present, connect and grow.
              </p>
              <p className="mb-6 text-sm leading-relaxed text-[#a2a6af]">
                A premium digital identity for business owners. Present every company you run behind one link, or share just one.
              </p>
              <div className="grid gap-3">
                <Link href="/register" className="lp-btn lp-btn-gold">Create your page <ArrowRight className="size-4" /></Link>
                <Link href="/demo" className="lp-btn">See the demo <ArrowRight className="size-4" /></Link>
              </div>
            </div>
          </div>
          <span className="lp-scroll" aria-hidden>SCROLL<i /></span>
        </section>

        <div className="lp-band" data-scene="view" aria-hidden>
          <div>
            {["Profile", "Companies", "Catalogues", "QR code", "Contact card", "WhatsApp", "Profile", "Companies", "Catalogues"].map((word, i) => (
              <span key={i}>{word} <b>/</b></span>
            ))}
          </div>
        </div>

        <Watch />

        <Connections />

        <section id="platform" className="lp-gallery" data-scene="pin">
          <div className="lp-pin">
          <div className="lp-wrap lp-section">
          <p className="lp-kicker" data-reveal>{"// The platform"}</p>
          <h2 className="lp-h2" data-reveal>Built for people<br />who run more than one</h2>
          <div className="lp-rail-clip">
          <div className="lp-tiles" data-track>
            {features.map(([name, text], i) => (
              <article key={name} className="lp-tile" data-reveal style={{ "--delay": `${(i % 2) * 120}ms` } as React.CSSProperties}>
                <strong aria-hidden>0{i + 1}</strong>
                <h3>{name}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
          </div>
          </div>
          </div>
        </section>

        <Details />

        <section id="how" className="lp-wrap lp-section">
          <p className="lp-kicker" data-reveal>{"// How it works"}</p>
          <h2 className="lp-h2" data-reveal>Three steps</h2>
          <ol className="lp-steps" data-scene="rail">
            <li className="lp-rail" aria-hidden />
            {steps.map(([name, text], i) => (
              <li key={name} className="lp-step" data-reveal>
                <small>STEP 0{i + 1}</small>
                <h3>{name}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <Questions />

        <section className="lp-wrap lp-section lp-cta" data-scene="enter">
          <h2><span className="lp-fill">Beyond a</span><span className="lp-fill">business card</span></h2>
          <div className="mt-10 flex flex-wrap justify-center gap-3" data-reveal>
            <Link href="/register" className="lp-btn lp-btn-gold">Register <ArrowRight className="size-4" /></Link>
            <Link href="/admin/login" className="lp-btn">Sign in</Link>
          </div>
        </section>
      </main>
      <footer className="lp-wrap lp-foot">VEYLOQ. Beyond a Business Card.<LegalLinks /></footer>
    </Frame>
  );
}
