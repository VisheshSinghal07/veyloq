"use client";

import { Camera, Smartphone, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type Picture = ImageBitmap | HTMLCanvasElement;
type Props = { onShot: (picture: Picture) => void; onClose: () => void; onFail: (message: string) => void; onPick: (input: HTMLInputElement) => void };
// Takes a real still from the camera. Android has it; elsewhere the video frame is used.
type Stills = { ImageCapture?: new (track: MediaStreamTrack) => { takePhoto: () => Promise<Blob> } };

/** A live viewfinder inside the page, so a card can be photographed without going through the gallery. */
export function LiveCamera({ onShot, onClose, onFail, onPick }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const fail = useRef(onFail);
  const [ready, setReady] = useState(false);
  const [taking, setTaking] = useState(false);

  useEffect(() => {
    let stream: MediaStream | undefined;
    let closed = false;
    const stop = () => stream?.getTracks().forEach((track) => track.stop());
    (async () => {
      try {
        // The rear camera on a phone; a computer uses whatever webcam it has.
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 3840 }, height: { ideal: 2160 } } });
        if (closed) return stop();
        // Keeps the card sharp as the phone moves closer, where the camera allows it.
        void stream.getVideoTracks()[0].applyConstraints({ advanced: [{ focusMode: "continuous" } as MediaTrackConstraintSet] }).catch(() => {});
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

  const frame = () => {
    const source = video.current!;
    const canvas = document.createElement("canvas");
    canvas.width = source.videoWidth;
    canvas.height = source.videoHeight;
    canvas.getContext("2d")!.drawImage(source, 0, 0);
    return canvas;
  };

  // A still is far sharper than a video frame, which is what the reader needs for small print.
  const still = async (): Promise<Picture> => {
    const Capture = (window as unknown as Stills).ImageCapture;
    const track = (video.current!.srcObject as MediaStream).getVideoTracks()[0];
    if (!Capture) return frame();
    try {
      // Some cameras never answer, so this does not wait for ever.
      const late = new Promise<never>((_, fail) => setTimeout(() => fail(new Error("slow camera")), 5000));
      return await createImageBitmap(await Promise.race([new Capture(track).takePhoto(), late]));
    } catch {
      return frame();
    }
  };

  const shoot = async () => {
    setTaking(true);
    onShot(await still());
  };

  return (
    <div className="grid justify-items-center gap-3">
      <video ref={video} className="scan-video" playsInline muted aria-label="Camera view" onLoadedData={() => setReady(true)} />
      <p className="text-xs text-silver">Fill the picture with the card, hold still, then press Capture.</p>
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" className="btn btn-primary" disabled={!ready || taking} onClick={shoot}><Camera size={16} aria-hidden /> {taking ? "Hold still…" : "Capture"}</button>
        {/* The phone's own camera app focuses and lights better than any web page can. */}
        <label className="btn cursor-pointer pointer-fine:hidden">
          <Smartphone size={16} aria-hidden /> Phone camera
          <input type="file" accept="image/*" capture="environment" className="sr-only" aria-label="Use the phone's camera" onChange={(e) => onPick(e.target)} />
        </label>
        <button type="button" className="btn" onClick={onClose}><X size={16} aria-hidden /> Cancel</button>
      </div>
    </div>
  );
}
