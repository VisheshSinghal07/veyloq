"use client";

// Files go straight from the browser to storage, so large PDFs never pass through the web server.
// The bucket enforces type, size and account folder; these checks only give quicker feedback.
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addDocument, setImage } from "@/lib/admin/actions";
import { DOCUMENT_TYPES } from "@/lib/admin/schema";
import { upload, uploadImage } from "@/lib/upload";

type ImageProps = { kind: "logo" | "banner" | "photo" | "member" | "group_logo"; id: string; folder: string; label: string; current?: string };

export function ImageUpload({ kind, id, folder, label, current }: ImageProps) {
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();

  const choose = (input: HTMLInputElement) => {
    const file = input.files?.[0];
    if (!file) return;
    setMessage("Uploading…");
    start(async () => {
      try {
        setMessage((await setImage(kind, id, await uploadImage(folder, file))).message);
        router.refresh();
      } catch (error) {
        setMessage(`Upload failed: ${(error as Error).message}`);
      }
      input.value = "";
    });
  };

  return (
    <div className="field">
      {label}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {current && <img src={current} alt={`Current ${label}`} className="h-24 w-full rounded-xl border border-white/10 bg-ink object-contain p-2" />}
      <input type="file" accept="image/png,image/jpeg,image/webp" aria-label={label} className="input" disabled={pending} onChange={(e) => choose(e.target)} />
      {current && (
        <button type="button" className="btn justify-self-start" disabled={pending}
          onClick={() => start(async () => { setMessage((await setImage(kind, id, null)).message); router.refresh(); })}>
          Remove
        </button>
      )}
      <span role="status" className="hint">{message}</span>
    </div>
  );
}

export function DocumentUpload({ businessId, folder }: { businessId: string; folder: string }) {
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();

  return (
    <form
      method="post"
      className="grid gap-4 md:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        const file = data.get("file") as File;
        if (!file?.size) return setMessage("Choose a PDF first.");
        if (file.type !== "application/pdf") return setMessage("Only PDF files are accepted.");
        if (file.size > 20 * 1024 * 1024) return setMessage("PDFs must be under 20 MB.");
        setMessage("Uploading…");
        start(async () => {
          try {
            const path = await upload("documents", folder, file);
            const result = await addDocument(businessId, { name: String(data.get("name")), type: data.get("type"), path, size: file.size });
            setMessage(result.message);
            if (result.ok) form.reset();
            router.refresh();
          } catch (error) {
            setMessage(`Upload failed: ${(error as Error).message}`);
          }
        });
      }}
    >
      <label className="field">Name<input name="name" required maxLength={100} className="input" placeholder="Product catalogue" /></label>
      <label className="field">Type
        <select name="type" className="input select">{DOCUMENT_TYPES.map((t) => (<option key={t} value={t}>{(t[0].toUpperCase() + t.slice(1)).replace("_", " ")}</option>))}</select>
      </label>
      <label className="field md:col-span-2">PDF file (up to 20 MB)<input type="file" name="file" accept="application/pdf" className="input" /></label>
      <div className="flex flex-wrap items-center gap-4 md:col-span-2">
        <button className="btn btn-primary" disabled={pending}>Upload document</button>
        <span role="status" className="text-sm text-champagne">{message}</span>
      </div>
    </form>
  );
}
