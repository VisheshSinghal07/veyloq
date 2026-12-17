import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const alt = "VEYLOQ: Beyond a Business Card";

export default function Image() {
  return ogImage({
    monogram: "V",
    title: "Beyond a Business Card.", subtitle: "One Identity. Infinite Connections.", eyebrow: "Digital business identity", primary: "#d4af37", secondary: "#15130b",
  });
}
