"use client";

import { Download, Mail, MessageCircle, Phone, Trash2, UserPlus } from "lucide-react";
import { useState, useTransition } from "react";
import { removeLead, setLeadStatus } from "@/lib/admin/saved";
import { mailHref, whatsappHref } from "@/lib/links";
import { chatNumber, saveFile, saveToPhone, toCsv } from "@/lib/phone-contact";
import { ActionButton } from "./confirm-button";

export type Contact = { id: string; name: string; phone: string | null; email: string | null; note: string | null; scanned: boolean; status: string; date: string };

const STATUSES = [["new", "New"], ["contacted", "Contacted"], ["done", "Done"]] as const;
const statusName = (value: string) => STATUSES.find(([key]) => key === value)?.[1] ?? value;

function Status({ contact }: { contact: Contact }) {
  const [pending, start] = useTransition();
  return (
    <select className="input select !min-h-10 !w-auto" aria-label={`Follow-up status of ${contact.name}`} disabled={pending} value={contact.status}
      onChange={(e) => { const status = e.target.value; start(() => setLeadStatus(contact.id, status)); }}>
      {STATUSES.map(([key, label]) => (<option key={key} value={key}>{label}</option>))}
    </select>
  );
}

const FILTERS = [["all", "All"], ["shared", "Shared with you"], ["scanned", "Scanned"]] as const;
const STEP = 50;
// Icons alone on a phone, so one row holds every action.
const ACTION = "btn !min-h-11 !min-w-11 flex-1 !px-0 sm:flex-none sm:!px-4";
const WORD = "sr-only sm:not-sr-only";

const origin = (c: Contact) => (c.scanned ? "Scanned card" : "Shared with you");

/** The owner's contacts, with search and one-tap follow-up. `from` signs the WhatsApp greeting. */
export function Contacts({ contacts, from }: { contacts: Contact[]; from?: string }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>("all");
  const [status, setStatus] = useState("");
  const [limit, setLimit] = useState(STEP);

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = contacts.filter((c) => {
    if (filter !== "all" && c.scanned !== (filter === "scanned")) return false;
    if (status && c.status !== status) return false;
    const text = [c.name, c.phone, c.phone?.replace(/\D/g, ""), c.email, c.note].join(" ").toLowerCase();
    return words.every((word) => text.includes(word));
  });

  const exportList = () =>
    saveFile("contacts.csv", "text/csv;charset=utf-8", toCsv([
      ["Name", "Phone", "Email", "Note", "How added", "Status", "Date"],
      ...shown.map((c) => [c.name, c.phone ?? "", c.email ?? "", c.note ?? "", origin(c), statusName(c.status), c.date]),
    ]));

  const greeting = (name: string) => `Hello ${name.split(" ")[0]},${from ? ` this is ${from}.` : ""}`;

  if (!contacts.length) {
    return <p className="mt-2 text-sm text-silver">No one yet. Visitors can press &ldquo;Share your details&rdquo; on your published pages.</p>;
  }

  return (
    <div className="mt-4 grid gap-3">
      <input type="search" className="input" placeholder="Search name, number, company…" aria-label="Search contacts"
        value={query} onChange={(e) => { setQuery(e.target.value); setLimit(STEP); }} />
      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={filter === key} className={`btn !min-h-10 !px-3 ${filter === key ? "btn-primary" : ""}`}
            onClick={() => { setFilter(key); setLimit(STEP); }}>
            {label}
          </button>
        ))}
        <select className="input select !min-h-10 !w-auto" aria-label="Filter by follow-up status" value={status}
          onChange={(e) => { setStatus(e.target.value); setLimit(STEP); }}>
          <option value="">Any status</option>
          {STATUSES.map(([key, label]) => (<option key={key} value={key}>{label}</option>))}
        </select>
        <button type="button" className="btn !min-h-10 sm:ml-auto" disabled={!shown.length} onClick={exportList}>
          <Download size={14} aria-hidden /> Export to Excel
        </button>
      </div>
      <p role="status" className="text-xs text-silver">{shown.length === contacts.length ? `${contacts.length} in all` : `${shown.length} of ${contacts.length}`}</p>
      <ul className="divide-y divide-white/8">
        {shown.slice(0, limit).map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-2 py-4">
            <p className="min-w-0 flex-1 text-sm break-words">
              <span className="block font-semibold">{c.name}</span>
              <span className="block text-silver">{[c.phone, c.email].filter(Boolean).join(" · ")}</span>
              {c.note && <span className="block text-silver">{c.note}</span>}
              <span className="block text-xs text-silver/70">{c.date} · {origin(c)}</span>
            </p>
            <Status contact={c} />
            <div className="flex w-full gap-1.5 sm:flex-wrap">
              {c.phone && (
                <>
                  <a className={ACTION} href={`tel:${c.phone.replace(/[^\d+]/g, "")}`}><Phone size={16} aria-hidden /> <span className={WORD}>Call</span></a>
                  <a className={ACTION} href={whatsappHref(chatNumber(c.phone), greeting(c.name))} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} aria-hidden /> <span className={WORD}>WhatsApp</span></a>
                </>
              )}
              {c.email && <a className={ACTION} href={mailHref(c.email)}><Mail size={16} aria-hidden /> <span className={WORD}>Email</span></a>}
              <button type="button" className={ACTION} onClick={() => saveToPhone({ name: c.name, phones: c.phone ? [c.phone] : [], email: c.email ?? undefined, note: c.note ?? undefined })}>
                <UserPlus size={16} aria-hidden /> <span className={WORD}>Add to phone</span>
              </button>
              <ActionButton className={ACTION} action={removeLead.bind(null, c.id)} question={`Permanently delete ${c.name}'s details?`}>
                <Trash2 size={16} aria-hidden /> <span className={WORD}>Delete</span>
              </ActionButton>
            </div>
          </li>
        ))}
      </ul>
      {!shown.length && <p className="text-sm text-silver">No contact matches that.</p>}
      {shown.length > limit && <button type="button" className="btn justify-self-start" onClick={() => setLimit(limit + STEP)}>Show more</button>}
    </div>
  );
}
