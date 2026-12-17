"use client";

import { Camera, ImageIcon, RotateCw, UserPlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Worker } from "tesseract.js";
import { saveScannedContact } from "@/lib/admin/saved";
import { mergeCards, parseCard, type Card } from "@/lib/card";
import { clean, findCard, readCard, toGray, type Gray, type Quad } from "@/lib/card-image";
import { saveToPhone } from "@/lib/phone-contact";
import { LiveCamera } from "./camera";
import { AdminForm } from "./form";
import { Field } from "./fields";

const CORNERS = ["Top left", "Top right", "Bottom right", "Bottom left"];

/** A copy of the picture no longer than `size`, optionally turned a quarter. */
function copy(source: ImageBitmap | HTMLCanvasElement, size: number, turn = false) {
  const scale = Math.min(1, size / Math.max(source.width, source.height));
  const width = Math.round(source.width * scale), height = Math.round(source.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = turn ? height : width;
  canvas.height = turn ? width : height;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  if (turn) {
    context.translate(height, 0);
    context.rotate(Math.PI / 2);
  }
  context.drawImage(source, 0, 0, width, height);
  return canvas;
}

const grayOf = (canvas: HTMLCanvasElement) =>
  toGray(canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);

function canvasOf({ data, width, height }: Gray) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const pixels = new ImageData(width, height);
  for (let i = 0; i < data.length; i++) pixels.data.set([data[i], data[i], data[i], 255], i * 4);
  canvas.getContext("2d")!.putImageData(pixels, 0, 0);
  return canvas;
}

/** Where the card seems to be, as shares of the photo's width and height. */
function locate(photo: HTMLCanvasElement): { quad: Quad; found: boolean } {
  const small = copy(photo, 400);
  const { data } = small.getContext("2d")!.getImageData(0, 0, small.width, small.height);
  // Red, green and blue on their own: a coloured card can be as bright as the table it lies on.
  const tints = [0, 1, 2].map((c) => ({ data: new Uint8ClampedArray(data.filter((_, i) => i % 4 === c)), width: small.width, height: small.height }));
  const found = findCard(grayOf(small), tints);
  const quad = found ?? [{ x: 0, y: 0 }, { x: small.width, y: 0 }, { x: small.width, y: small.height }, { x: 0, y: small.height }];
  return { quad: quad.map((p) => ({ x: p.x / small.width, y: p.y / small.height })) as Quad, found: !!found };
}

const BOXES = [
  { key: "name", label: "Name", max: 80 },
  { key: "title", label: "Job title", max: 100 },
  { key: "company", label: "Company", max: 100 },
  { key: "phone", label: "Phone", max: 30, type: "tel" },
  { key: "other_phones", label: "Other numbers", max: 100, type: "tel" },
  { key: "email", label: "Email", max: 200, mode: "email" },
  { key: "website", label: "Website", max: 120, mode: "url" },
  { key: "address", label: "Address", max: 200 },
] as const;
type Values = Record<(typeof BOXES)[number]["key"], string>;

const valuesOf = ({ phones, ...card }: Card): Values => ({ ...card, phone: phones[0] ?? "", other_phones: phones.slice(1).join(", ") });
const cardOf = ({ phone, other_phones, ...values }: Values): Card => ({ ...values, phones: [phone, ...other_phones.split(",")].map((p) => p.trim()).filter(Boolean) });

type Photo = { canvas: HTMLCanvasElement; src: string };

/** Reads a paper card on this device. The photo is never uploaded. */
export function ScanCard() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [photo, setPhoto] = useState<Photo>();
  const [quad, setQuad] = useState<Quad>();
  const [card, setCard] = useState<{ id: number; values: Values }>();
  // Which side of the card the live camera is open for.
  const [camera, setCamera] = useState<"front" | "back">();
  // Kept while the other side is photographed, so its details are added to these.
  const front = useRef<Card>(null);
  const worker = useRef<Promise<Worker>>(null);
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => () => void worker.current?.then((w) => w.terminate()), []);

  const read = async (canvas: HTMLCanvasElement, corners: Quad) => {
    setBusy(true);
    setCard(undefined);
    setMessage("Reading the card… the first time takes a little longer.");
    try {
      worker.current ??= import("tesseract.js").then(({ createWorker }) =>
        createWorker("eng", 1, { workerPath: "/ocr/worker.min.js", corePath: "/ocr/core", langPath: "/ocr", workerBlobURL: false }));
      const reader = await worker.current;
      const inPhoto = corners.map((p) => ({ x: p.x * canvas.width, y: p.y * canvas.height })) as Quad;
      const lines = await readCard(grayOf(canvas), inPhoto, async (flat) => {
        const { data } = await reader.recognize(canvasOf(clean(flat)), {}, { blocks: true });
        return (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines)).map((l) => ({
          size: l.bbox.y1 - l.bbox.y0,
          words: l.words.map((w) => ({ text: w.text, sure: w.confidence })),
        }));
      });
      const found = parseCard(lines);
      const values = valuesOf(front.current ? mergeCards(front.current, found) : found);
      setCard({ id: Date.now(), values });
      setMessage(
        values.name || values.phone || values.email
          ? "Check the details, correct anything wrong, then save."
          : "Not much could be read. Drag the dots to the card's corners and read again, or take a closer, sharper photo.",
      );
    } catch (error) {
      console.error(error);
      worker.current = null;
      setMessage("That photo could not be read. Try another one.");
    }
    setBusy(false);
  };

  const show = (canvas: HTMLCanvasElement) => {
    const { quad: corners, found } = locate(canvas);
    setPhoto({ canvas, src: canvas.toDataURL("image/jpeg", 0.85) });
    setQuad(corners);
    setCard(undefined);
    if (found) void read(canvas, corners);
    else setMessage("Drag the four dots to the corners of the card, then press Read card.");
  };

  const choose = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    if (input.dataset.side !== "back") front.current = null;
    try {
      show(copy(await createImageBitmap(file), 2200));
    } catch {
      setMessage("That file is not a photo this browser can open. Try a JPG or PNG.");
    }
  };

  const openCamera = (side: "front" | "back") => {
    if (side === "front") front.current = null;
    else if (card) front.current = cardOf(card.values);
    setMessage("");
    setCamera(side);
  };

  const move = (corner: number, x: number, y: number) => {
    const within = (n: number) => Math.min(1, Math.max(0, n));
    setQuad((q) => q && (q.map((p, i) => (i === corner ? { x: within(x), y: within(y) } : p)) as Quad));
  };

  return (
    <section className="panel grid gap-4 p-5 md:p-7">
      <h2 className="block-title">Scan a paper card</h2>
      <p className="text-sm text-silver">
        Lay the card flat on a plain surface and fill most of the picture with it. It is read on your device and not uploaded. English text only.
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary" disabled={busy || !!camera} onClick={() => openCamera("front")}>
          <Camera size={16} aria-hidden /> {busy ? "Reading…" : "Take photo"}
        </button>
        <label className={`btn cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}>
          <ImageIcon size={16} aria-hidden /> Choose photo
          <input type="file" accept="image/*" className="sr-only" aria-label="Choose a card photo" disabled={busy} onChange={(e) => { setCamera(undefined); void choose(e.target); }} />
        </label>
      </div>
      {camera && (
        <LiveCamera
          onShot={(shot) => { setCamera(undefined); show(copy(shot, 2200)); }}
          onClose={() => setCamera(undefined)}
          onPick={(input) => { input.dataset.side = camera; setCamera(undefined); void choose(input); }}
          onFail={(text) => { setCamera(undefined); setMessage(text); }}
        />
      )}
      {photo && quad && (
        <div className="grid gap-3">
          <div ref={frame} className="scan-frame" style={{ width: `min(100% - 1.2rem, ${(26 * photo.canvas.width) / photo.canvas.height}rem)` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.src} alt="Your card photo" />
            <svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden>
              <polygon points={quad.map((p) => `${p.x},${p.y}`).join(" ")} />
            </svg>
            {quad.map((p, i) => (
              <button
                key={CORNERS[i]}
                type="button"
                className="scan-dot"
                aria-label={`${CORNERS[i]} corner of the card. Drag, or use the arrow keys.`}
                style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
                onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
                onPointerMove={(e) => {
                  if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                  const box = frame.current!.getBoundingClientRect();
                  move(i, (e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height);
                }}
                onKeyDown={(e) => {
                  const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
                  if (!step) return;
                  e.preventDefault();
                  move(i, p.x + step[0] / 100, p.y + step[1] / 100);
                }}
              />
            ))}
          </div>
          <p className="text-xs text-silver">The gold outline should sit on the card. If it does not, drag the dots onto its corners and read again.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn" disabled={busy} onClick={() => read(photo.canvas, quad)}>Read card</button>
            <button type="button" className="btn" disabled={busy} onClick={() => show(copy(photo.canvas, 2200, true))}>
              <RotateCw size={14} aria-hidden /> Turn photo
            </button>
          </div>
        </div>
      )}
      <p role="status" className="text-sm text-champagne">{message}</p>
      {card && (
        <div key={card.id} className="grid gap-4">
          <AdminForm action={saveScannedContact} submit="Save contact">
            <div className="grid gap-4 md:grid-cols-2">
              {BOXES.map((box) => (
                <Field key={box.key} label={box.label} name={box.key} maxLength={box.max} required={box.key === "name"}
                  type={"type" in box ? box.type : undefined} inputMode={"mode" in box ? box.mode : undefined}
                  value={card.values[box.key]}
                  onChange={(e) => setCard({ ...card, values: { ...card.values, [box.key]: e.target.value } })} />
              ))}
            </div>
          </AdminForm>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn" onClick={() => saveToPhone({ ...card.values, phones: cardOf(card.values).phones })}><UserPlus size={16} aria-hidden /> Add to phone contacts</button>
            <button type="button" className="btn" disabled={busy || !!camera} onClick={() => openCamera("back")}>
              <Camera size={16} aria-hidden /> Photograph the other side
            </button>
            <label className={`btn cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}>
              <ImageIcon size={16} aria-hidden /> Choose the other side
              <input type="file" accept="image/*" data-side="back" className="sr-only" aria-label="Photo of the other side" disabled={busy}
                onChange={(e) => { front.current = cardOf(card.values); setCamera(undefined); void choose(e.target); }} />
            </label>
          </div>
        </div>
      )}
    </section>
  );
}
