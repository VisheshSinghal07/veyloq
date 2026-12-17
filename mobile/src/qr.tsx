// The same QR code the website draws: black on white with the diamond in the middle.
import QRCode from "qrcode";
import { useMemo } from "react";
import Svg, { Path, Rect } from "react-native-svg";

export function Qr({ url, size }: { url: string; size: number }) {
  const { dots, n } = useMemo(() => {
    const { modules } = QRCode.create(url, { errorCorrectionLevel: "H" });
    let dots = "";
    for (let y = 0; y < modules.size; y++)
      for (let x = 0; x < modules.size; x++) if (modules.get(y, x)) dots += `M${x + 2} ${y + 2}h1.02v1.02h-1.02z`;
    return { dots, n: modules.size };
  }, [url]);
  const width = n + 4;
  const centre = width / 2;
  const tile = n * 0.22;
  const reach = tile * 0.3;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${width} ${width}`}>
      <Rect width={width} height={width} rx={2} fill="#fff" />
      <Path d={dots} fill="#07080b" />
      <Rect x={centre - (tile + 1.4) / 2} y={centre - (tile + 1.4) / 2} width={tile + 1.4} height={tile + 1.4} rx={(tile + 1.4) * 0.24} fill="#fff" />
      <Rect x={centre - tile / 2} y={centre - tile / 2} width={tile} height={tile} rx={tile * 0.22} fill="#07080b" />
      <Path d={`M${centre} ${centre - reach}L${centre + reach} ${centre}L${centre} ${centre + reach}L${centre - reach} ${centre}Z`} fill="none" stroke="#d4af37" strokeWidth={tile * 0.1} />
    </Svg>
  );
}
