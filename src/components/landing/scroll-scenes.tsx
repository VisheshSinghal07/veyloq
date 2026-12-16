"use client";

import { useEffect } from "react";

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** How far through its scene an element is, from 0 to 1. */
function progress(el: HTMLElement, mode: string) {
  const vh = window.innerHeight;
  const box = el.getBoundingClientRect();
  if (mode === "page") return clamp(window.scrollY / (document.documentElement.scrollHeight - vh || 1));
  if (mode === "hero") return clamp(window.scrollY / (vh * 0.9));
  if (mode === "pin") return clamp(-box.top / (box.height - vh || 1));
  if (mode === "rail") return clamp((vh * 0.75 - box.top) / box.height);
  if (mode === "enter") return clamp((vh - box.top) / (box.height * 0.95));
  return clamp((vh - box.top) / (vh + box.height));
}

/**
 * Feeds each [data-scene] element a smoothed --p variable that the stylesheet animates from.
 * Without it (no script, or reduced motion) the page stays in its finished, static layout.
 */
export function ScrollScenes() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".lp");
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    root.classList.add("lp-motion");

    const scenes = [...root.querySelectorAll<HTMLElement>("[data-scene]")].map((el) => ({ el, now: -1 }));
    const tracks = [...root.querySelectorAll<HTMLElement>("[data-track]")];
    let frame = 0;

    const tick = () => {
      frame = 0;
      let moving = false;
      for (const scene of scenes) {
        const target = progress(scene.el, scene.el.dataset.scene!);
        const next = scene.now < 0 || Math.abs(target - scene.now) < 0.0008 ? target : scene.now + (target - scene.now) * 0.16;
        if (next !== target) moving = true;
        if (next !== scene.now) scene.el.style.setProperty("--p", next.toFixed(4));
        scene.now = next;
      }
      if (moving) frame = requestAnimationFrame(tick);
    };
    const run = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const measure = () => {
      for (const track of tracks) track.style.setProperty("--travel", `${Math.max(0, track.scrollWidth - track.parentElement!.clientWidth)}px`);
      run();
    };

    measure();
    window.addEventListener("scroll", run, { passive: true });
    window.addEventListener("resize", measure);
    document.fonts.ready.then(measure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", run);
      window.removeEventListener("resize", measure);
      root.classList.remove("lp-motion");
    };
  }, []);

  return null;
}
