"use client";

import { Diamond } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";

// True once a page is up. Moving around the site after that must not bring the opening screen back.
let landed = false;
export const markLanded = () => {
  landed = true;
};

type Props = { name: string; role?: string; photoUrl?: string; group?: { name: string; logoUrl?: string } };

/** The opening screen: the group's logo if there is one, otherwise the person themself. */
export function Intro({ name, role, photoUrl, group }: Props) {
  // Decided once, so the screen a visitor lands on matches what the server sent.
  const [show] = useState(() => typeof window === "undefined" || !landed);

  useEffect(() => {
    if (!show) return;
    try {
      sessionStorage.setItem("intro", "1");
    } catch {}
  }, [show]);

  if (!show) return null;
  const logo = group?.logoUrl;
  const face = logo ?? photoUrl;

  return (
    <div className="intro" aria-hidden="true">
      <div className="grid justify-items-center px-8 text-center">
        <span className={logo ? "intro-emblem" : "intro-emblem is-round"}>
          <svg viewBox="0 0 100 100">
            {logo ? <rect x="1" y="1" width="98" height="98" rx="6" pathLength={1} /> : <circle cx="50" cy="50" r="49" pathLength={1} />}
          </svg>
          {face
            ? <Image src={face} alt="" width={160} height={160} priority className={logo ? "size-full object-contain p-4" : "size-full rounded-full object-cover"} />
            : <Diamond size={52} strokeWidth={1.25} className="text-gold" />}
        </span>
        <p className="intro-name">{logo ? group.name : name}</p>
        {!logo && role && <p className="intro-role">{role}</p>}
      </div>
      <p className="intro-credit">Created by <b>VEYLOQ</b></p>
    </div>
  );
}
