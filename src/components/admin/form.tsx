"use client";

import { startTransition, useActionState } from "react";
import type { FormState } from "@/lib/admin/schema";

type Props = {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  submit: string;
  children: React.ReactNode;
  /** Keeps the save button on screen. */
  sticky?: boolean;
};

/** Submits without clearing the fields, so nothing typed is lost when validation fails. */
export function AdminForm({ action, submit, children, sticky }: Props) {
  const [state, run, pending] = useActionState(action, { ok: false, message: "" });
  return (
    <form
      method="post"
      className="grid gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => run(data));
      }}
    >
      {children}
      <div className={`flex flex-wrap items-center gap-4 ${sticky ? "save-bar" : ""}`}>
        <button className="btn btn-primary" disabled={pending}>{pending ? "Saving…" : submit}</button>
        <p role="status" className={`text-sm ${state.ok ? "text-champagne" : "text-red-300"}`}>{pending ? "" : state.message}</p>
      </div>
    </form>
  );
}
