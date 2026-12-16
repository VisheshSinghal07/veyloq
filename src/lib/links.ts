const digits = (value: string) => value.replace(/\D/g, "");

export const telHref = (phone: string) => `tel:+${digits(phone)}`;
export const mailHref = (email: string) => `mailto:${email}`;
export const whatsappHref = (phone: string, message?: string) =>
  `https://wa.me/${digits(phone)}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
export const hostLabel = (url: string) => new URL(url).host.replace(/^www\./, "");
