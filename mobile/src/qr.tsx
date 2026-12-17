// The same QR code the website draws: soft strokes, rounded eyes and the diamond in the middle.
import QRCode from "qrcode";
import { useMemo } from "react";
import Svg, { Path, Rect } from "react-native-svg";

const DARK = "#0b0a07";
const QUIET = 2;

export function Qr({ url, size }: { url: string; size: number }) {
  const { dots, n } = useMemo(() => {
    const { modules } = QRCode.create(url, { errorCorrectionLevel: "H" });
    const n = modules.size;
    const centre = n / 2;
    const clear = (n * 0.22) / 2 + 0.7;
    const eye = (x: number, y: number) => (x < 7 || x >= n - 7) && (y < 7 || y >= n - 7) && !(x >= n - 7 && y >= n - 7);
    const logo = (x: number, y: number) => Math.abs(x + 0.5 - centre) < clear && Math.abs(y + 0.5 - centre) < clear;
    const on = (x: number, y: number) => x < n && y < n && Boolean(modules.get(y, x)) && !eye(x, y) && !logo(x, y);
    // Neighbouring dots are joined into soft strokes, which scanners read far better than separate dots.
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
    return { dots, n };
  }, [url]);
  const width = n + QUIET * 2;
  const centre = width / 2;
  const tile = n * 0.22;
  const reach = tile * 0.3;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${width} ${width}`}>
      <Rect width={width} height={width} rx={3} fill="#fff" />
      <Path d={dots} fill={DARK} />
      {[[0, 0], [n - 7, 0], [0, n - 7]].flatMap(([x, y]) => [
        <Rect key={`ring-${x}-${y}`} x={x + QUIET + 0.5} y={y + QUIET + 0.5} width={6} height={6} rx={1.9} fill="none" stroke={DARK} strokeWidth={1} />,
        <Rect key={`core-${x}-${y}`} x={x + QUIET + 2} y={y + QUIET + 2} width={3} height={3} rx={1} fill={DARK} />,
      ])}
      <Rect x={centre - tile / 2} y={centre - tile / 2} width={tile} height={tile} rx={tile * 0.26} fill={DARK} />
      <Path d={`M${centre} ${centre - reach}L${centre + reach} ${centre}L${centre} ${centre + reach}L${centre - reach} ${centre}Z`} fill="none" stroke="#d4af37" strokeWidth={tile * 0.11} />
    </Svg>
  );
}
