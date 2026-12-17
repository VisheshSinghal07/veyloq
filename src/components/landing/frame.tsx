import { Archivo } from "next/font/google";
import Link from "next/link";
import "@/app/landing.css";

const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo" });

const tabs = [["demo", "Demo"], ["platform", "Platform"], ["nfc", "NFC"], ["app", "App"], ["how", "How it works"]];

/** Shared black-and-gold frame with the header used by the landing and sign-in pages. */
export function Frame({ children, sections = false }: { children: React.ReactNode; sections?: boolean }) {
  return (
    <div className={`lp ${archivo.variable}`}>
      <div className="lp-grid" aria-hidden />
      <div className="lp-bar">
      <header className="lp-wrap lp-head">
        <Link href="/" className="lp-logo">
          <i aria-hidden />
          <span>VEYLOQ<b>.</b></span>
        </Link>
        <nav className="lp-nav" aria-label="Main">
          {sections && tabs.map(([id, name]) => <a key={id} href={`#${id}`} className="lp-section-link">{name}</a>)}
          <Link href="/admin/login">Sign in</Link>
          <Link href="/register" className="lp-btn lp-btn-gold">Register</Link>
        </nav>
      </header>
      {sections && (
        <nav className="lp-wrap lp-tabs" aria-label="Sections">
          {tabs.map(([id, name]) => <a key={id} href={`#${id}`}>{name}</a>)}
        </nav>
      )}
      </div>
      {children}
    </div>
  );
}
