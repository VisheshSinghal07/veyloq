"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import type { PhoneNumber } from "@/lib/types";

const LIMIT = 5;

/** Further phone numbers, sent with the surrounding form as JSON. */
export function Numbers({ initial }: { initial: PhoneNumber[] }) {
  const [rows, setRows] = useState(() => initial.map((row, id) => ({ id, ...row })));
  const [next, setNext] = useState(initial.length);
  const change = (id: number, change: Partial<PhoneNumber>) => setRows((list) => list.map((r) => (r.id === id ? { ...r, ...change } : r)));
  const filled = rows.filter((r) => r.number.trim()).map(({ number, whatsapp }) => ({ number, whatsapp }));

  return (
    <div className="grid gap-3 md:col-span-2">
      <input type="hidden" name="extra_numbers" value={JSON.stringify(filled)} />
      {rows.map((row) => (
        <div key={row.id} className="flex flex-wrap items-center gap-3">
          <input type="tel" className="input min-w-0 !w-auto flex-1" placeholder="+91 98765 43210" aria-label="Another phone number" maxLength={24}
            value={row.number} onChange={(e) => change(row.id, { number: e.target.value })} />
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" className="size-5 accent-gold" checked={row.whatsapp} onChange={(e) => change(row.id, { whatsapp: e.target.checked })} />
            On WhatsApp
          </label>
          <button type="button" className="btn !w-12 flex-none !px-0" aria-label="Remove number" onClick={() => setRows(rows.filter((r) => r.id !== row.id))}>
            <Trash2 size={16} />
          </button>
        </div>
      ))}
      {rows.length < LIMIT && (
        <button type="button" className="btn justify-self-start"
          onClick={() => { setRows([...rows, { id: next, number: "", whatsapp: true }]); setNext(next + 1); }}>
          <Plus size={16} /> Add number
        </button>
      )}
    </div>
  );
}
