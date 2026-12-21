import { LegalLinks } from "@/components/legal";
import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Connections } from "@/components/landing/connections";
import { Frame } from "@/components/landing/frame";
import { Details, Questions, Watch } from "@/components/landing/showcase";
import { ScrollScenes } from "@/components/landing/scroll-scenes";
import { ShowCard } from "@/components/landing/show-card";
import { brandedQr } from "@/lib/qr";
import { SITE_URL } from "@/lib/site";

const title = "VEYLOQ | Beyond a Business Card";
const description = "One Identity. Infinite Connections. A smarter way to present, connect and grow.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "/", type: "website" },
  twitter: { card: "summary_large_image" },
};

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
            </h1>
          </div>
          <div className="lp-side">
            <ShowCard code={brandedQr(`${SITE_URL}/demo`).src} />
            <div className="lp-card">
              <p className="mb-6 text-lg leading-relaxed font-bold">
                One link for all your companies. Share it by QR code or NFC card.
              </p>
              <div className="grid gap-3">
                <Link href="/register" className="lp-btn lp-btn-gold">Create your page <ArrowRight className="size-4" /></Link>
                <Link href="/demo" className="lp-btn">See the demo <ArrowRight className="size-4" /></Link>
              </div>
            </div>
          </div>
          <span className="lp-scroll" aria-hidden>SCROLL<i /></span>
        </section>

        <Watch />

        <Connections />

        <Details />

        <section id="how" className="lp-wrap lp-section">
          <h2 className="lp-h2" data-reveal>Three steps</h2>
          <ol className="lp-steps" data-scene="rail">
            <li className="lp-rail" aria-hidden />
            {steps.map(([name, text], i) => (
              <li key={name} className="lp-step" data-reveal>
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
