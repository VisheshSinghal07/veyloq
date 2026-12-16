"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { finishTour } from "@/lib/admin/actions";

const steps = [
  { id: "overview", title: "Home", text: "Your link and QR code, how many people visited and what they tapped." },
  { id: "profile", title: "My profile", text: "Start here. Add your name, photo and contacts, then tick Published and save." },
  { id: "companies", title: "Companies", text: "Add each business you run. It stays a private draft until you press Publish." },
  { id: "customize", title: "Customize", text: "Pick the colours, font and shape visitors see. It starts in black and gold." },
  { id: "sharing", title: "Sharing", text: "Send your link on WhatsApp or email, or download a QR code to print." },
  { id: "saved", title: "Contacts", text: "People who left their details on your pages, and the pages you saved from others." },
];

const START = "veyloq:tour";

/** A button that plays the tutorial again. */
export function TourButton() {
  return <button type="button" className="btn" onClick={() => window.dispatchEvent(new Event(START))}>Take the tour</button>;
}

/** Offered on a person's first visit only. It counts as shown even if they leave without answering. */
export function Tour({ offer }: { offer: boolean }) {
  // -1 is the question; 0 and up are the steps; null is closed.
  const [step, setStep] = useState<number | null>(offer ? -1 : null);
  const [box, setBox] = useState<DOMRect>();
  const dialog = useRef<HTMLDialogElement>(null);
  const open = step !== null;
  const current = step !== null && step >= 0 ? steps[step] : undefined;
  const remembered = useRef(false);

  useEffect(() => {
    if (!offer || remembered.current) return;
    remembered.current = true;
    void finishTour();
  }, [offer]);

  useEffect(() => {
    const replay = () => setStep(0);
    window.addEventListener(START, replay);
    return () => window.removeEventListener(START, replay);
  }, []);

  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
  }, [open]);

  // Follow the highlighted menu item, whichever menu this screen size shows.
  useEffect(() => {
    if (!current) return setBox(undefined);
    const measure = () => {
      const target = [...document.querySelectorAll(`[data-tour="${current.id}"]`)].find((el) => el.getClientRects().length);
      setBox(target?.getBoundingClientRect());
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [current]);

  const close = useCallback(() => setStep(null), []);

  if (!open) return null;
  return (
    <dialog ref={dialog} className="tour" aria-labelledby="tour-title" onCancel={(e) => { e.preventDefault(); close(); }}>
      {box ? (
        <div className="tour-spot" style={{ top: box.top - 4, left: box.left - 4, width: box.width + 8, height: box.height + 8 }} />
      ) : (
        <div className="tour-shade" />
      )}
      <div className="tour-card">
        {current ? (
          <>
            <p className="eyebrow">Step {step! + 1} of {steps.length}</p>
            <h2 id="tour-title">{current.title}</h2>
            <p>{current.text}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-primary" onClick={() => (step! + 1 < steps.length ? setStep(step! + 1) : close())}>
                {step! + 1 < steps.length ? "Next" : "Done"}
              </button>
              {step! > 0 && <button type="button" className="btn" onClick={() => setStep(step! - 1)}>Back</button>}
              <button type="button" className="btn" onClick={close}>Skip</button>
            </div>
          </>
        ) : (
          <>
            <p className="eyebrow">Welcome to VEYLOQ</p>
            <h2 id="tour-title">Would you like a short tutorial?</h2>
            <p>Six quick steps show you where everything is.</p>
            <div className="flex gap-2">
              <button type="button" className="btn btn-primary" onClick={() => setStep(0)}>Start</button>
              <button type="button" className="btn" onClick={close}>Skip</button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
