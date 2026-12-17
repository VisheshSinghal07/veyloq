"use client";

import { Nfc } from "lucide-react";
import { useState } from "react";

/**
 * The card in the opening screen. It leans towards the pointer and turns over to show a real code
 * for the demo, so a visitor can try the thing with their own phone.
 */
export function ShowCard({ code }: { code: string }) {
  const [turned, setTurned] = useState(false);

  const lean = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--x", ((event.clientX - box.left) / box.width - 0.5).toFixed(3));
    event.currentTarget.style.setProperty("--y", ((event.clientY - box.top) / box.height - 0.5).toFixed(3));
  };
  const rest = (event: React.PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.style.removeProperty("--x");
    event.currentTarget.style.removeProperty("--y");
  };

  return (
    <button
      type="button" className={`lp-show ${turned ? "is-turned" : ""}`} onClick={() => setTurned(!turned)} onPointerMove={lean} onPointerLeave={rest}
      aria-label={turned ? "Show the front of the card" : "Turn the card over to scan the demo"} aria-pressed={turned}
    >
      <span className="lp-show-in">
        <span className="lp-show-face">
          <i className="lp-show-mark" />
          <Nfc className="lp-show-nfc" aria-hidden />
          <b>Kabir Anand</b>
          <small>Founder · Anand Group</small>
          <em>VEYLOQ</em>
        </span>
        <span className="lp-show-face lp-show-back">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={code} alt="QR code that opens the demo page" />
          <span className="lp-show-say"><b>Scan<br />me</b><i /><small>Live demo</small></span>
        </span>
      </span>
      <span className="lp-show-hint">Tap to turn</span>
    </button>
  );
}
