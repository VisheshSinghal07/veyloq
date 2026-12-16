// Browser-side helpers for the dashboard's contact list and card scanner.
export type PhoneContact = {
  name: string;
  title?: string;
  company?: string;
  phones: string[];
  email?: string;
  website?: string;
  address?: string;
  note?: string;
};

/** A file made in the browser, saved to the device. */
export function saveFile(name: string, type: string, body: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([body], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/** Hands the details to the phone's own contacts app. */
export function saveToPhone(v: PhoneContact) {
  const safe = (text: string) => text.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, " ");
  const [first = "", ...rest] = v.name.split(" ");
  const lines = [
    "BEGIN:VCARD", "VERSION:3.0",
    `N:${safe(rest.join(" "))};${safe(first)};;;`, `FN:${safe(v.name)}`,
    v.company && `ORG:${safe(v.company)}`, v.title && `TITLE:${safe(v.title)}`,
    ...v.phones.map((p) => `TEL;TYPE=CELL:${p.replace(/[^\d+]/g, "")}`),
    v.email && `EMAIL;TYPE=WORK:${safe(v.email)}`, v.website && `URL:${safe(v.website)}`,
    v.address && `ADR;TYPE=WORK:;;${safe(v.address)};;;;`,
    v.note && `NOTE:${safe(v.note)}`,
    "END:VCARD",
  ].filter(Boolean);
  saveFile(`${v.name.replace(/[^A-Za-z0-9]+/g, "-") || "contact"}.vcf`, "text/vcard", lines.join("\r\n") + "\r\n");
}

// Visitors type these, and a spreadsheet would run a cell that starts like a formula. A leading tab stops that.
const cell = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? `\t${value}` : value).replace(/"/g, '""')}"`;

/** A CSV that Excel and Google Sheets open; the first mark tells Excel it is UTF-8. */
export const toCsv = (rows: string[][]) => "﻿" + rows.map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";

/** WhatsApp needs the country code; a bare ten-digit number here is an Indian mobile. */
export function chatNumber(phone: string) {
  const digits = phone.replace(/\D/g, "").replace(/^0+/, "");
  return digits.length === 10 && !phone.trim().startsWith("+") ? `91${digits}` : digits;
}
