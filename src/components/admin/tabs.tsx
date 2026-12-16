"use client";

import { useState } from "react";

/** Shows the parts marked with the chosen tab. The rest stays in the page, so a form keeps every field. */
export function Tabs({ tabs, children }: { tabs: { id: string; label: string }[]; children: React.ReactNode }) {
  const [active, setActive] = useState(tabs[0].id);
  return (
    <div
      className="tabs grid gap-6"
      data-active={active}
      // A required field on a hidden tab would block saving silently, so show its tab.
      onInvalidCapture={(event) => {
        const field = event.target as HTMLInputElement;
        const tab = field.closest<HTMLElement>("[data-tab]")?.dataset.tab;
        if (tab && tab !== active && !tab.includes(" ")) {
          setActive(tab);
          setTimeout(() => field.reportValidity());
        }
      }}
    >
      <div className="tab-list" role="tablist">
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={active === t.id} onClick={() => setActive(t.id)}>{t.label}</button>
        ))}
      </div>
      {children}
    </div>
  );
}
