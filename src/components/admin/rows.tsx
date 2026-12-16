"use client";

import { ImagePlus, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { uploadImage } from "@/lib/upload";

type Column = { key: string; label: string; max: number };
type Row = Record<string, string>;
/** Lets each row carry one photo, stored under `folder`. `base` is where stored photos are served from. */
type Photo = { folder: string; base: string };

/** A short repeatable list, sent with the surrounding form as JSON. */
export function Rows({ name, columns, initial, limit, addLabel, photo }: { name: string; columns: Column[]; initial: Row[]; limit: number; addLabel: string; photo?: Photo }) {
  const [rows, setRows] = useState(() => initial.map((row, id) => ({ id, row })));
  const [next, setNext] = useState(initial.length);
  const [message, setMessage] = useState("");
  const filled = rows.map((r) => r.row).filter((row) => columns.some((c) => row[c.key]?.trim()));
  const keys = [...columns.map((c) => c.key), ...(photo ? ["image_path"] : [])];

  // Uses the latest rows, because typing can continue while a photo uploads.
  const change = (id: number, key: string, value: string) =>
    setRows((list) => list.map((r) => (r.id === id ? { id, row: { ...r.row, [key]: value } } : r)));

  const choose = async (id: number, input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = "";
    if (!file || !photo) return;
    setMessage("Uploading photo…");
    try {
      change(id, "image_path", await uploadImage(photo.folder, file));
      setMessage("Photo added. Press Save changes to keep it.");
    } catch (error) {
      setMessage((error as Error).message);
    }
  };

  return (
    <div className="grid gap-3 md:col-span-2">
      <input type="hidden" name={name} value={JSON.stringify(filled.map((row) => Object.fromEntries(keys.map((key) => [key, row[key] ?? ""]))))} />
      {rows.map(({ id, row }) => (
        <div key={id} className="flex flex-wrap items-center gap-2">
          {photo && (row.image_path ? (
            <span className="relative size-12 flex-none">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`${photo.base}${row.image_path}`} alt="" className="size-12 rounded-lg border border-white/10 object-cover" />
              <button type="button" className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-ink ring-1 ring-white/30" aria-label="Remove photo" onClick={() => change(id, "image_path", "")}>
                <X size={12} />
              </button>
            </span>
          ) : (
            <label className="btn !w-12 flex-none cursor-pointer !px-0" title="Add photo">
              <ImagePlus size={16} />
              <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" aria-label="Add photo" onChange={(e) => choose(id, e.target)} />
            </label>
          ))}
          {columns.map((column, i) => (
            <input
              key={column.key}
              className={`input min-w-0 ${i === 0 ? "!w-full sm:!w-48" : "flex-1"}`}
              placeholder={column.label}
              aria-label={column.label}
              maxLength={column.max}
              value={row[column.key] ?? ""}
              onChange={(e) => change(id, column.key, e.target.value)}
            />
          ))}
          <button type="button" className="btn !w-12 flex-none !px-0" aria-label="Remove" onClick={() => setRows(rows.filter((r) => r.id !== id))}>
            <Trash2 size={16} />
          </button>
        </div>
      ))}
      {photo && <span role="status" className="hint">{message}</span>}
      {rows.length < limit && (
        <button
          type="button"
          className="btn justify-self-start"
          onClick={() => {
            setRows([...rows, { id: next, row: {} }]);
            setNext(next + 1);
          }}
        >
          <Plus size={16} /> {addLabel}
        </button>
      )}
    </div>
  );
}
