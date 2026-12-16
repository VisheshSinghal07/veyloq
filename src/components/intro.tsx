"use client";

import { useEffect } from "react";
import { Mark } from "./mark";

export function Intro({ monogram, name }: { monogram: string; name: string }) {
  useEffect(() => {
    try {
      sessionStorage.setItem("intro", "1");
    } catch {}
  }, []);

  return (
    <div className="intro" aria-hidden="true">
      <div className="grid justify-items-center">
        <Mark monogram={monogram} name={name} size={88} />
        <div className="hairline" />
      </div>
    </div>
  );
}
