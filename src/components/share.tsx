"use client";

import { Check, Copy, Download, Mail, MessageCircle, Share2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { brandedCard, toPng } from "@/lib/qr";

export type ShareTarget = { label: string; path: string; title: string; note?: string };

type Props = {
  targets: ShareTarget[];
  children?: React.ReactNode;
  className?: string;
  label?: string;
};

export function ShareButton({ targets, children, className = "btn", label }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} aria-label={label} data-tap="share" onClick={() => setOpen(true)}>
        {children ?? (<><Share2 size={16} /> Share</>)}
      </button>
      {/* In document.body, so the dock and revealed panels cannot restyle or hide the sheet. */}
      {open && createPortal(<ShareSheet targets={targets} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

function ShareSheet({ targets, onClose }: { targets: ShareTarget[]; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const [qr, setQr] = useState<{ url: string; png: string; svg: string }>();
  const [status, setStatus] = useState("");

  const target = targets[index];
  // The sheet only renders after a click, so window is always available here.
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || window.location.origin;
  const url = new URL(target.path, origin).href;
  const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])/.test(url);
  const fileName = `qr-${target.path.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "profile"}`;
  const code = qr?.url === url ? qr : undefined;

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const { src } = brandedCard(url, target.title, target.note);
    toPng(src)
      .then((png) => !cancelled && setQr({ url, png, svg: src }))
      .catch(() => !cancelled && setStatus("The QR code could not be created."));
    return () => {
      cancelled = true;
    };
  }, [url, target.title, target.note]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Link copied");
    } catch {
      dialog.current?.querySelector("input")?.select();
      setStatus("Press and hold the link to copy it");
    }
  };

  // WhatsApp reads *bold* and _italic_; every other app gets the same words without the marks.
  const invite = target.path.startsWith("/files/") ? "Open the document" : "View contact details and more";
  const chat = [`*${target.title}*`, target.note && `_${target.note}_`, "", `${invite}:`, url, "", "◆ Shared with VEYLOQ"];
  const plain = [target.title, target.note, "", `${invite}:`, url, "", "Shared with VEYLOQ"];
  const lines = (list: (string | undefined)[]) => list.filter((line) => line !== undefined).join("\n");
  const text = encodeURIComponent(target.title);
  const whatsapp = encodeURIComponent(lines(chat));
  const mail = encodeURIComponent(lines(plain));
  const link = encodeURIComponent(url);

  // A real picture in the chat, rather than hoping the other app draws a preview of the link.
  const card = code && new File([Uint8Array.from(atob(code.png.split(",")[1]), (c) => c.charCodeAt(0))], `${fileName}.png`, { type: "image/png" });
  const sendCard = card && navigator.canShare?.({ files: [card] }) ? () => navigator.share({ files: [card], text: lines(plain) }).catch(() => {}) : undefined;
  const apps = [
    { name: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${link}` },
    { name: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${link}` },
    { name: "X", href: `https://twitter.com/intent/tweet?text=${text}&url=${link}` },
  ];

  return (
    <dialog
      ref={dialog}
      className="sheet"
      aria-labelledby="share-title"
      onClose={onClose}
      onClick={(event) => event.target === dialog.current && dialog.current?.close()}
    >
      <div className="grid gap-5 p-6 text-left">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Share</p>
            <h2 id="share-title" className="mt-1 text-2xl">{target.label}</h2>
          </div>
          <button type="button" className="btn !min-h-10 !w-10 flex-none !px-0" aria-label="Close" onClick={() => dialog.current?.close()}>
            <X size={16} />
          </button>
        </div>

        {targets.length > 1 && (
          <label className="grid gap-2 text-xs font-semibold text-silver">
            What would you like to share?
            <select
              className="input select"
              value={index}
              onChange={(event) => {
                setIndex(Number(event.target.value));
                setStatus("");
              }}
            >
              {targets.map((t, i) => (<option key={t.path} value={i}>{t.label}</option>))}
            </select>
          </label>
        )}

        <div className="flex gap-2">
          <input readOnly value={url} aria-label="Link" className="min-w-0 flex-1 rounded-full border border-white/15 bg-ink px-4 text-xs text-silver" />
          <button type="button" className="btn btn-primary" onClick={copy}>
            {status === "Link copied" ? <Check size={16} /> : <Copy size={16} />} Copy
          </button>
        </div>
        <p role="status" className="-mt-3 min-h-4 text-xs text-champagne">{status}</p>

        <div className="-mt-3 grid grid-cols-2 gap-2">
          <a className="btn" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${whatsapp}`}>
            <MessageCircle size={16} /> WhatsApp
          </a>
          <a className="btn" href={`mailto:?subject=${text}&body=${mail}`}>
            <Mail size={16} /> Email
          </a>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {apps.map((app) => (
            <a key={app.name} className="btn !px-2" target="_blank" rel="noopener noreferrer" href={app.href}>{app.name}</a>
          ))}
        </div>
        {"share" in navigator && (
          <button type="button" className="btn" onClick={() => navigator.share({ title: target.title, text: [target.title, target.note].filter(Boolean).join("\n"), url }).catch(() => {})}>
            <Share2 size={16} /> More apps
          </button>
        )}

        <div className="hairline" />

        <div className="grid justify-items-center gap-3">
          <div className="qr-card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {code && <img src={code.svg} alt={`QR code card for ${url}`} />}
          </div>
          {sendCard && (
            <button type="button" className="btn btn-primary w-52" onClick={sendCard}>
              <Share2 size={16} /> Send as picture
            </button>
          )}
          {code && (
            <div className="flex gap-2">
              <a className="btn !min-h-10" href={code.png} download={`${fileName}.png`}><Download size={14} /> Save card</a>
              <a className="btn !min-h-10" href={code.svg} download={`${fileName}.svg`}><Download size={14} /> SVG (print)</a>
            </div>
          )}
          {isLocal && (
            <p className="text-center text-xs text-silver">
              This is a preview address. The link and QR code work only on this computer until the site is published.
            </p>
          )}
        </div>
      </div>
    </dialog>
  );
}
