"use client";

import { Camera, RotateCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Worker } from "tesseract.js";
import { saveScannedContact } from "@/lib/admin/saved";
import { parseCard } from "@/lib/card";
import { clean, findCard, flatten, toGray, type Gray, type Quad } from "@/lib/card-image";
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
  const found = findCard(grayOf(small));
  const quad = found ?? [{ x: 0, y: 0 }, { x: small.width, y: 0 }, { x: small.width, y: small.height }, { x: 0, y: small.height }];
  return { quad: quad.map((p) => ({ x: p.x / small.width, y: p.y / small.height })) as Quad, found: !!found };
}

type Photo = { canvas: HTMLCanvasElement; src: string };

/** Reads a paper card on this device. The photo is never uploaded. */
export function ScanCard() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [photo, setPhoto] = useState<Photo>();
  const [quad, setQuad] = useState<Quad>();
  const [card, setCard] = useState<{ id: number; fields: ReturnType<typeof parseCard> }>();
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
      const inPhoto = corners.map((p) => ({ x: p.x * canvas.width, y: p.y * canvas.height })) as Quad;
      const flat = canvasOf(clean(flatten(grayOf(canvas), inPhoto)));
      const { data } = await (await worker.current).recognize(flat, {}, { blocks: true });
      const lines = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines)).map((l) => ({
        size: l.bbox.y1 - l.bbox.y0,
        words: l.words.map((w) => ({ text: w.text, sure: w.confidence })),
      }));
      const fields = parseCard(lines);
      setCard({ id: Date.now(), fields });
      setMessage(
        fields.name || fields.phone || fields.email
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
    try {
      show(copy(await createImageBitmap(file), 2200));
    } catch {
      setMessage("That file is not a photo this browser can open. Try a JPG or PNG.");
    }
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
      <label className={`btn btn-primary cursor-pointer justify-self-start ${busy ? "pointer-events-none opacity-60" : ""}`}>
        <Camera size={16} /> {busy ? "Reading…" : photo ? "Another photo" : "Choose or take a photo"}
        <input type="file" accept="image/*" className="sr-only" aria-label="Card photo" disabled={busy} onChange={(e) => choose(e.target)} />
      </label>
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
        // A new key shows the next card's details in fresh boxes.
        <div key={card.id}>
          <AdminForm action={saveScannedContact} submit="Save contact">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Name" name="name" required maxLength={80} defaultValue={card.fields.name} />
              <Field label="Phone" name="phone" type="tel" maxLength={30} defaultValue={card.fields.phone} />
              <Field label="Email" name="email" inputMode="email" maxLength={200} defaultValue={card.fields.email} />
              <Field label="Note" name="note" maxLength={500} defaultValue={card.fields.note} />
            </div>
          </AdminForm>
        </div>
      )}
    </section>
  );
}
