import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import type { Theme } from "./theme";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_TYPE = "image/jpeg";

// WhatsApp drops pictures much over 600 KB, which a photograph saved as PNG easily passes.
async function jpeg(image: ImageResponse) {
  const data = await sharp(Buffer.from(await image.arrayBuffer())).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(data), { headers: { "content-type": OG_TYPE, "cache-control": "public, max-age=60, s-maxage=60, stale-while-revalidate=86400" } });
}

type Props = { monogram: string; title: string; subtitle: string; eyebrow: string; primary: string; secondary: string; logoUrl?: string; /** logoUrl is a person's photograph. */ photo?: boolean; background?: string; text?: string; muted?: string; font?: Theme["font"] };

// The headline follows the owner's chosen font. All are open-licensed (assets/fonts).
const HEADLINE: Record<Theme["font"], { file: string; weight: 700 | 800 }> = {
  veyloq: { file: "archivo-latin-800-normal.woff", weight: 800 },
  classic: { file: "cormorant-garamond-latin-700-normal.woff", weight: 700 },
  modern: { file: "space-grotesk-latin-700-normal.woff", weight: 700 },
  editorial: { file: "playfair-display-latin-700-normal.woff", weight: 700 },
};

const fontFile = (file: string) => readFile(join(process.cwd(), "assets/fonts", file));

// The renderer refuses some addresses (a local database, for one), so the logo is fetched here and inlined.
async function inline(url?: string) {
  if (!url || !/\.(png|jpe?g)$/i.test(url)) return undefined;
  try {
    const response = await fetch(url);
    if (!response.ok) return undefined;
    const type = response.headers.get("content-type") ?? "image/png";
    return `data:${type};base64,${Buffer.from(await response.arrayBuffer()).toString("base64")}`;
  } catch {
    return undefined;
  }
}

const Diamond = ({ size, colour, filled }: { size: number; colour: string; filled?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M12 2 22 12 12 22 2 12Z" fill={filled ? colour : "none"} stroke={colour} strokeWidth={filled ? 0 : 3} />
  </svg>
);

/**
 * Link preview card shown by WhatsApp, LinkedIn and email apps. Everything is centred, because
 * small previews crop the sides.
 */
export async function ogImage({ monogram, title, subtitle, eyebrow, primary, secondary, logoUrl, background = "#050505", text = "#f6f4ee", muted = "#a9a7a2", font = "veyloq", photo = false }: Props) {
  const headline = HEADLINE[font];
  const [logo, display, body] = await Promise.all([inline(logoUrl), fontFile(headline.file), fontFile("archivo-latin-500-normal.woff")]);
  const titleSize = title.length <= 14 ? 94 : title.length <= 24 ? 76 : title.length <= 36 ? 62 : 48;
  const line = `${primary}66`;
  // A person who is their own group would otherwise be named twice.
  const over = eyebrow.trim().toLowerCase() === title.trim().toLowerCase() ? "" : eyebrow;

  const brand = (
    <div style={{ display: "flex", alignItems: "center" }}>
      <Diamond size={24} colour="#d4af37" />
      <div style={{ display: "flex", marginLeft: 14, fontSize: 22, letterSpacing: 10, color: text }}>VEYLOQ</div>
    </div>
  );
  const invite = (
    <div style={{ display: "flex", padding: "14px 34px", borderRadius: 40, backgroundColor: primary, color: background, fontSize: 21, letterSpacing: 5 }}>TAP TO CONNECT</div>
  );
  const fonts = [
    { name: "Display", data: display, weight: headline.weight, style: "normal" as const },
    { name: "Body", data: body, weight: 500 as const, style: "normal" as const },
  ];

  // A photograph gets a banner of its own: the person large on one side, their name on the other.
  if (photo && logo) {
    return jpeg(new ImageResponse(
      (
        <div style={{ width: "100%", height: "100%", display: "flex", padding: 28, fontFamily: "Body", color: text, backgroundColor: background, backgroundImage: `radial-gradient(circle at 75% 0%, ${secondary} 0%, ${background} 72%)` }}>
          <div style={{ display: "flex", width: 440, height: "100%", padding: 7, borderRadius: 28, border: `2px solid ${primary}` }}>
            <img src={logo} width={422} height={556} style={{ objectFit: "cover", objectPosition: "50% 30%", borderRadius: 20 }} alt="" />
          </div>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "flex-start", justifyContent: "space-between", padding: "34px 24px 22px 52px" }}>
            {brand}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
              {over ? <div style={{ display: "flex", marginBottom: 18, fontSize: 21, letterSpacing: 7, color: primary }}>{over.toUpperCase()}</div> : null}
              <div style={{ display: "flex", maxWidth: 620, fontFamily: "Display", fontSize: title.length <= 16 ? 82 : title.length <= 28 ? 62 : 48, lineHeight: 1.08 }}>{title}</div>
              <div style={{ display: "flex", width: 110, height: 3, marginTop: 26, backgroundColor: primary }} />
              {subtitle ? <div style={{ display: "flex", maxWidth: 600, marginTop: 24, fontSize: 30, lineHeight: 1.35, color: muted }}>{subtitle}</div> : null}
            </div>
            {invite}
          </div>
        </div>
      ),
      { ...OG_SIZE, fonts },
    ));
  }

  return jpeg(new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", padding: 28, fontFamily: "Body", color: text, backgroundColor: background, backgroundImage: `radial-gradient(circle at 50% 0%, ${secondary} 0%, ${background} 72%)` }}>
        <div style={{ flex: 1, display: "flex", padding: 8, border: `2px solid ${primary}` }}>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", padding: "30px 48px 26px", border: `1px solid ${line}` }}>
            <div style={{ display: "flex", width: 190, height: 190, alignItems: "center", justifyContent: "center", borderRadius: 95, border: `2px solid ${primary}`, padding: 7 }}>
              <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", borderRadius: 88, border: `1px solid ${line}`, color: primary, fontSize: 64, fontFamily: "Display" }}>
                {logo ? <img src={logo} width={126} height={126} style={{ objectFit: "contain" }} alt="" /> : monogram}
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
              {over ? <div style={{ display: "flex", marginBottom: 16, fontSize: 21, letterSpacing: 9, color: primary }}>{over.toUpperCase()}</div> : null}
              <div style={{ display: "flex", justifyContent: "center", maxWidth: 1000, fontFamily: "Display", fontSize: titleSize, lineHeight: 1.08 }}>{title}</div>
              <div style={{ display: "flex", alignItems: "center", marginTop: 24 }}>
                <div style={{ display: "flex", width: 130, height: 1, backgroundColor: line, marginRight: 18 }} />
                <Diamond size={14} colour={primary} filled />
                <div style={{ display: "flex", width: 130, height: 1, backgroundColor: line, marginLeft: 18 }} />
              </div>
              {subtitle ? <div style={{ display: "flex", justifyContent: "center", maxWidth: 880, marginTop: 22, fontSize: 30, lineHeight: 1.35, color: muted }}>{subtitle}</div> : null}
            </div>

            {brand}
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts },
  ));
}
