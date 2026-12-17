import { Archivo } from "next/font/google";
import Link from "next/link";
import "@/app/landing.css";

const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo" });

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
          {sections && (
            <>
              <a href="#demo" className="lp-section-link">Demo</a>
              <a href="#platform" className="lp-section-link">Platform</a>
              <a href="#nfc" className="lp-section-link">NFC</a>
              <a href="#app" className="lp-section-link">App</a>
              <a href="#how" className="lp-section-link">How it works</a>
            </>
          )}
          <Link href="/admin/login">Sign in</Link>
          <Link href="/register" className="lp-btn lp-btn-gold">Register</Link>
        </nav>
      </header>
      </div>
      {children}
    </div>
  );
}
