"use client";

import { Camera, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type Props = { onShot: (frame: HTMLCanvasElement) => void; onClose: () => void; onFail: (message: string) => void };

/** A live viewfinder inside the page, so a card can be photographed without going through the gallery. */
export function LiveCamera({ onShot, onClose, onFail }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const fail = useRef(onFail);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let stream: MediaStream | undefined;
    let closed = false;
    const stop = () => stream?.getTracks().forEach((track) => track.stop());
    (async () => {
      try {
        // The rear camera on a phone; a computer uses whatever webcam it has.
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
        if (closed) return stop();
        video.current!.srcObject = stream;
        await video.current!.play();
      } catch (error) {
        if (closed) return;
        const refused = (error as Error)?.name === "NotAllowedError";
        fail.current(refused
          ? "The camera is blocked. Allow camera access for this site in your browser, or use Choose photo."
          : "No camera could be opened here. Use Choose photo instead.");
      }
    })();
    return () => {
      closed = true;
      stop();
    };
  }, []);

  const shoot = () => {
    const source = video.current!;
    const canvas = document.createElement("canvas");
    canvas.width = source.videoWidth;
    canvas.height = source.videoHeight;
    canvas.getContext("2d")!.drawImage(source, 0, 0);
    onShot(canvas);
  };

  return (
    <div className="grid justify-items-center gap-3">
      <video ref={video} className="scan-video" playsInline muted aria-label="Camera view" onLoadedData={() => setReady(true)} />
      <p className="text-xs text-silver">Fill the picture with the card, hold still, then press Capture.</p>
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" className="btn btn-primary" disabled={!ready} onClick={shoot}><Camera size={16} aria-hidden /> Capture</button>
        <button type="button" className="btn" onClick={onClose}><X size={16} aria-hidden /> Cancel</button>
      </div>
    </div>
  );
}
