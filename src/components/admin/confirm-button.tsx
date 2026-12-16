"use client";

import { useTransition } from "react";

/** A button that runs a server action, asking first when `question` is set. */
export function ActionButton({ action, question, children, className = "btn" }: { action: () => Promise<void>; question?: string; children: React.ReactNode; className?: string }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" className={className} disabled={pending} onClick={() => (!question || window.confirm(question)) && start(action)}>
      {children}
    </button>
  );
}
