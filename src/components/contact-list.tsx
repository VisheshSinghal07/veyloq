import { ArrowUpRight, Globe, Link2, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { hostLabel, mailHref, telHref, whatsappHref } from "@/lib/links";

import type { PhoneNumber } from "@/lib/types";

type Props = {
  phone?: string;
  whatsapp?: string;
  extraNumbers?: PhoneNumber[];
  email?: string;
  website?: string;
  address?: string;
  mapsUrl?: string;
  links?: { platform: string; url: string }[];
};

export function ContactList({ phone, whatsapp, extraNumbers = [], email, website, address, mapsUrl, links = [] }: Props) {
  const numbers = new Map<string, { number: string; onWhatsapp: boolean }>();
  for (const [number, onWhatsapp] of [[phone, false], [whatsapp, true], ...extraNumbers.map((n) => [n.number, n.whatsapp] as const)] as const) {
    if (!number) continue;
    const key = number.replace(/\D/g, "");
    const seen = numbers.get(key);
    numbers.set(key, { number: seen?.number ?? number, onWhatsapp: onWhatsapp || Boolean(seen?.onWhatsapp) });
  }
  const rows = [
    // Each number once: a call row, then WhatsApp if it is on it.
    ...[...numbers].flatMap(([key, { number, onWhatsapp }]) => [
      { icon: Phone, label: "Call now", value: number, href: telHref(key) },
      ...(onWhatsapp ? [{ icon: MessageCircle, label: "WhatsApp", value: number, href: whatsappHref(key) }] : []),
    ]),
    email && { icon: Mail, label: "Email", value: email, href: mailHref(email) },
    website && { icon: Globe, label: "Visit website", value: hostLabel(website), href: website },
    address && { icon: MapPin, label: "Open in Maps", value: address, href: mapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` },
    ...links.map((link) => ({ icon: Link2, label: link.platform, value: hostLabel(link.url), href: link.url })),
  ].filter((row) => !!row);

  if (!rows.length) return null;

  return (
    <ul className="panel divide-y divide-white/8">
      {rows.map(({ icon: Icon, label, value, href }) => {
        const body = (
          <>
            <Icon size={18} className="flex-none text-(--brand)" />
            <span className="min-w-0 flex-1">
              <span className="block text-[0.7rem] font-semibold tracking-wider text-silver uppercase">{label}</span>
              <span className="block break-words text-sm">{value}</span>
            </span>
          </>
        );
        const external = href?.startsWith("http");
        return (
          <li key={`${label}-${value}`}>
            {href ? (
              <a href={href} data-tap={label === "Visit website" ? "website" : undefined} className="flex items-center gap-4 p-4 transition-colors hover:bg-white/4" {...(external && { target: "_blank", rel: "noopener noreferrer" })}>
                {body}
                <ArrowUpRight size={16} className="flex-none text-silver" />
              </a>
            ) : (
              <div className="flex items-center gap-4 p-4">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
