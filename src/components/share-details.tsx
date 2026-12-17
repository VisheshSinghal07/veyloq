"use client";

import { Send } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { isDemo } from "@/lib/demo";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/env";

/** Lets a visitor leave their own details for the page's owner. */
export function ShareDetails({ number, to }: { number: string; to: string }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [problem, setProblem] = useState("");

  const send = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const get = (name: string) => String(form.get(name) ?? "").trim();
    // People never see this field. Programs that fill everything in do.
    if (get("company_site")) return setState("sent");
    if (!get("phone") && !get("email")) return setProblem("Add a phone number or an email address.");
    setProblem("");
    setState("sending");
    if (isDemo(number)) return setState("sent");
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/send_lead`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ target_number: number, visitor_name: get("name"), visitor_phone: get("phone"), visitor_email: get("email"), visitor_note: get("note") }),
    }).catch(() => null);
    if (response?.ok) return setState("sent");
    setState("idle");
    setProblem("Your details could not be sent. Please try again later.");
  };

  if (state === "sent") return <p role="status" className="panel mt-5 p-5 text-sm">{isDemo(number) ? "This is a demo, so nothing was sent. On a real page," : "Thank you."} {to} {isDemo(number) ? "would now have your details." : "now has your details."}</p>;
  if (!open) return <button type="button" className="btn btn-primary mt-5" onClick={() => setOpen(true)}><Send size={16} /> Share your details</button>;

  return (
    <form onSubmit={send} className="panel mt-5 grid gap-4 p-5">
      <label className="field">Your name<input className="input" name="name" autoComplete="name" maxLength={80} required /></label>
      <label className="field">Phone<input className="input" name="phone" type="tel" autoComplete="tel" maxLength={30} /></label>
      <label className="field">Email<input className="input" name="email" type="email" autoComplete="email" maxLength={200} /></label>
      <label className="field">Message (optional)<textarea className="input" name="note" rows={2} maxLength={500} /></label>
      <input name="company_site" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <p className="text-xs text-silver">These are sent to {to}. <Link href="/privacy" className="underline">Privacy</Link></p>
      <p role="alert" className="min-h-4 text-xs text-red-300">{problem}</p>
      <button className="btn btn-primary" disabled={state === "sending"}><Send size={16} /> {state === "sending" ? "Sending…" : "Send"}</button>
    </form>
  );
}
