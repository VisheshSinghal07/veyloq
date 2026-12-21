const digits = (value: string) => value.replace(/\D/g, "");

export const telHref = (phone: string) => `tel:+${digits(phone)}`;
// Visitors type addresses too: a "?" left as it is could add a hidden copy to the message.
export const mailHref = (email: string) => `mailto:${encodeURIComponent(email).replace(/%40/g, "@")}`;
export const whatsappHref = (phone: string, message?: string) =>
  `https://wa.me/${digits(phone)}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
export const hostLabel = (url: string) => new URL(url).host.replace(/^www\./, "");
