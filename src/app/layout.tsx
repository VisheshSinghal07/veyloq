import type { Metadata, Viewport } from "next";
import { Archivo, Cormorant_Garamond, Manrope, Playfair_Display, Space_Grotesk } from "next/font/google";
import { Effects } from "@/components/effects";
import { IS_SAMPLE_CONTENT } from "@/lib/env";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

// Archivo is the default. The others download only when a theme uses them.
const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo" });
const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-cormorant", preload: false });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", preload: false });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk", preload: false });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", preload: false });
const fonts = [archivo, cormorant, manrope, grotesk, playfair].map((f) => f.variable).join(" ");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // Sample content must not be indexed by search engines.
  robots: IS_SAMPLE_CONTENT ? { index: false, follow: false } : undefined,
};

export const viewport: Viewport = { themeColor: "#050505", viewportFit: "cover" };

// Runs before first paint: enables reveal styles and skips the intro after the first view.
const boot = `(function(){var d=document.documentElement;d.classList.add("js");try{if(sessionStorage.getItem("intro"))d.classList.add("intro-seen")}catch(e){}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fonts} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body>
        {children}
        <Effects />
      </body>
    </html>
  );
}
