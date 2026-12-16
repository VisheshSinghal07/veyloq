import Image from "next/image";

type Props = { monogram: string; name: string; logoUrl?: string; size?: number; photo?: boolean };

/** The company logo, or a monogram until one is uploaded. */
export function Mark({ monogram, name, logoUrl, size = 56, photo }: Props) {
  return (
    <span className={photo ? "mark avatar" : "mark"} style={{ width: size, height: size, fontSize: size * 0.38 }} role="img" aria-label={photo ? name : `${name} logo`}>
      {!logoUrl ? monogram : photo
        // A person's photo fills the box; a logo keeps its own shape inside it.
        ? <Image src={logoUrl} alt="" width={size} height={size} className="!size-full rounded-[inherit] object-cover" />
        : <Image src={logoUrl} alt="" width={Math.round(size * 0.7)} height={Math.round(size * 0.7)} className="!size-[72%] object-contain" />}
    </span>
  );
}
