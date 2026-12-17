"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { markLanded } from "./intro";

/** Scroll reveals and the card pointer light, handled once for the whole page. */
export function Effects() {
  const pathname = usePathname();

  useEffect(markLanded, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("in");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    const watch = () => document.querySelectorAll("[data-reveal]:not(.in)").forEach((el) => observer.observe(el));
    watch();
    // A page behind a loading screen, such as a preview, arrives after this has run.
    const arrivals = new MutationObserver(watch);
    arrivals.observe(document.body, { childList: true, subtree: true });

    const light = (event: PointerEvent) => {
      const card = (event.target as Element).closest<HTMLElement>(".card");
      if (!card) return;
      const box = card.getBoundingClientRect();
      card.style.setProperty("--x", `${event.clientX - box.left}px`);
      card.style.setProperty("--y", `${event.clientY - box.top}px`);
    };
    document.addEventListener("pointermove", light, { passive: true });

    return () => {
      observer.disconnect();
      arrivals.disconnect();
      document.removeEventListener("pointermove", light);
    };
  }, [pathname]);

  return null;
}
