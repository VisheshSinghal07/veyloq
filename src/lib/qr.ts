// VEYLOQ's QR codes: the plain square one, and the card people share or print.
import QRCode from "qrcode";

const DARK = "#0b0a07";
const GOLD = "#d4af37";
const PEARL = "#f6f4ee";
const QUIET = 3; // empty squares around the code, needed by scanners
const FONT = "Archivo, Helvetica, Arial, sans-serif";

/** The code alone: round dots, soft corner eyes and the VEYLOQ diamond in the middle. */
function drawing(url: string) {
  // "H" still reads with up to 30% of the code covered; the logo covers far less.
  const { modules } = QRCode.create(url, { errorCorrectionLevel: "H" });
  const n = modules.size;
  const width = n + QUIET * 2;
  const centre = width / 2;
  const tile = n * 0.22;
  const clear = tile / 2 + 0.7;
  const eye = (x: number, y: number) => (x < 7 || x >= n - 7) && (y < 7 || y >= n - 7) && !(x >= n - 7 && y >= n - 7);
  const logo = (x: number, y: number) => Math.abs(x + 0.5 + QUIET - centre) < clear && Math.abs(y + 0.5 + QUIET - centre) < clear;

  // Neighbouring dots are joined into soft strokes, which scanners read far better than separate dots.
  const on = (x: number, y: number) => x < n && y < n && Boolean(modules.get(y, x)) && !eye(x, y) && !logo(x, y);
  let dots = "";
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (!on(x, y)) continue;
      const left = x + QUIET;
      const top = y + QUIET;
      dots += `M${left} ${top + 0.5}a.5.5 0 1 0 1 0a.5.5 0 1 0-1 0z`;
      if (on(x + 1, y)) dots += `M${left + 0.5} ${top}v1h1v-1z`;
      if (on(x, y + 1)) dots += `M${left} ${top + 0.5}v1h1v-1z`;
    }
  }
  const eyes = [[0, 0], [n - 7, 0], [0, n - 7]]
    .map(([x, y]) =>
      `<rect x="${x + QUIET + 0.5}" y="${y + QUIET + 0.5}" width="6" height="6" rx="1.9" fill="none" stroke="${DARK}" stroke-width="1"/>` +
      `<rect x="${x + QUIET + 2}" y="${y + QUIET + 2}" width="3" height="3" rx="1" fill="${DARK}"/>`)
    .join("");
  const reach = tile * 0.3;
  const body =
    `<path d="${dots}" fill="${DARK}"/>${eyes}` +
    `<rect x="${centre - tile / 2}" y="${centre - tile / 2}" width="${tile}" height="${tile}" rx="${tile * 0.26}" fill="${DARK}"/>` +
    `<path d="M${centre} ${centre - reach}L${centre + reach} ${centre}L${centre} ${centre + reach}L${centre - reach} ${centre}Z" fill="none" stroke="${GOLD}" stroke-width="${tile * 0.11}"/>`;
  return { body, width };
}

const asImage = (svg: string) => ({ svg, src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` });

/** A square code for small places on screen. */
export function brandedQr(url: string) {
  const { body, width } = drawing(url);
  return asImage(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${width}" width="1024" height="1024">` +
      `<rect width="${width}" height="${width}" fill="#fff"/>${body}</svg>`,
  );
}

const safe = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const short = (text: string, most: number) => (text.length > most ? `${text.slice(0, most - 1).trimEnd()}…` : text);

/** The card people share or print: the name, the code and the VEYLOQ mark on black and gold. */
export function brandedCard(url: string, title: string, detail = "") {
  const { body, width } = drawing(url);
  const name = short(title, 34);
  const size = Math.min(44, Math.floor(900 / Math.max(name.length, 1)));
  const words = (y: number, text: string, px: number, colour: string, spacing = 0, weight = 700) =>
    `<text x="${300 + spacing / 2}" y="${y}" text-anchor="middle" font-family="${FONT}" font-weight="${weight}" font-size="${px}" letter-spacing="${spacing}" fill="${colour}">${safe(text)}</text>`;
  const corner = (x: number, y: number, turn: number) =>
    `<path d="M0 44V14A14 14 0 0 1 14 0H44" transform="translate(${x} ${y}) rotate(${turn})" fill="none" stroke="${GOLD}" stroke-width="4" stroke-linecap="round"/>`;

  return asImage(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 840" width="1080" height="1512">` +
      `<defs><radialGradient id="glow" cx="50%" cy="0%" r="75%"><stop offset="0" stop-color="#2b2310"/><stop offset="1" stop-color="#0a0a09"/></radialGradient></defs>` +
      `<rect width="600" height="840" rx="36" fill="url(#glow)"/>` +
      `<rect x="16" y="16" width="568" height="808" rx="26" fill="none" stroke="${GOLD}" stroke-opacity="0.45" stroke-width="1.5"/>` +
      `<path d="M300 48L316 64L300 80L284 64Z" fill="none" stroke="${GOLD}" stroke-width="3.5"/>` +
      words(112, "VEYLOQ", 17, PEARL, 9) +
      words(176, name, size, PEARL, 0, 800) +
      (detail ? words(208, short(detail.toUpperCase(), 40), 14, GOLD, 3) : "") +
      `<rect x="96" y="238" width="408" height="408" rx="34" fill="#fff"/>` +
      `<svg x="112" y="254" width="376" height="376" viewBox="0 0 ${width} ${width}">${body}</svg>` +
      corner(76, 218, 0) + corner(524, 218, 90) + corner(524, 666, 180) + corner(76, 666, 270) +
      words(720, "SCAN TO CONNECT", 20, GOLD, 6) +
      words(752, short(url.replace(/^https?:\/\//, ""), 52), 14, "#a9a7a2", 0, 500) +
      `<path d="M260 784H340" stroke="${GOLD}" stroke-opacity="0.5"/>` +
      words(808, "Created by VEYLOQ", 12, "#77756f", 2, 500) +
      `</svg>`,
  );
}

/** A PNG copy for apps that do not accept SVG. Browser only. */
export async function toPng(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  canvas.getContext("2d")!.drawImage(image, 0, 0);
  return canvas.toDataURL("image/png");
}
