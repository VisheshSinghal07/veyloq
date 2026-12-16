// The QR code, with the VEYLOQ diamond in the middle and the name underneath.
import QRCode from "qrcode";

const DARK = "#07080b";
const GOLD = "#d4af37";
const QUIET = 3; // empty squares around the code, needed by scanners
const CAPTION = 4; // room under it for the name

export function brandedQr(url: string) {
  // "H" still reads with up to 30% of the code covered; the logo covers far less.
  const { modules } = QRCode.create(url, { errorCorrectionLevel: "H" });
  const n = modules.size;
  let dots = "";
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) if (modules.get(y, x)) dots += `M${x + QUIET} ${y + QUIET}h1v1h-1z`;
  }

  const width = n + QUIET * 2;
  const height = width + CAPTION;
  const centre = width / 2;
  const tile = n * 0.22;
  const at = (size: number) => centre - size / 2;
  const reach = tile * 0.3;

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="1024" height="${Math.round((1024 * height) / width)}">` +
    `<rect width="${width}" height="${height}" fill="#fff"/>` +
    `<path d="${dots}" fill="${DARK}" shape-rendering="crispEdges"/>` +
    `<rect x="${at(tile + 1.4)}" y="${at(tile + 1.4)}" width="${tile + 1.4}" height="${tile + 1.4}" rx="${(tile + 1.4) * 0.24}" fill="#fff"/>` +
    `<rect x="${at(tile)}" y="${at(tile)}" width="${tile}" height="${tile}" rx="${tile * 0.22}" fill="${DARK}"/>` +
    `<path d="M${centre} ${centre - reach}L${centre + reach} ${centre}L${centre} ${centre + reach}L${centre - reach} ${centre}Z" fill="none" stroke="${GOLD}" stroke-width="${tile * 0.1}"/>` +
    `<text x="${centre}" y="${width + CAPTION * 0.45}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="2.3" letter-spacing="1.1" fill="${DARK}">VEYLOQ</text>` +
    `</svg>`;

  return { svg, src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` };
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
