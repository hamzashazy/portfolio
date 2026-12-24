"use client";

import { useState } from "react";
import { Check, Loader2, Send } from "lucide-react";
import { cn } from "@/lib/utils";

const fields = [
  { name: "name", label: "Name", min: 2, error: "Tell me your name", placeholder: "Your name", autoComplete: "name" },
  { name: "email", label: "Email", min: 3, error: "That email does not look right", placeholder: "you@company.com", autoComplete: "email", type: "email" },
  { name: "subject", label: "Subject", min: 3, error: "A short subject helps", placeholder: "What is this about?", wide: true },
  { name: "message", label: "Message", min: 20, error: "Say a little more, at least 20 characters", placeholder: "A few lines about the project, timeline and what you need.", wide: true, area: true },
];

// Tuned for the emerald band: soft red that keeps contrast on the dark surface in both themes.
const input =
  "w-full rounded-xl border border-border bg-card px-3.5 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-[oklch(0.76_0.13_25)]";

export function ContactForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const sending = state === "sending";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const values = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, String(v).trim()]));
    const bad: Record<string, string> = {};
    for (const f of fields) {
      const el = form.elements.namedItem(f.name) as HTMLInputElement;
      if (values[f.name].length < f.min || !el.validity.valid) bad[f.name] = f.error;
    }
    setErrors(bad);
    const first = fields.find((f) => bad[f.name]);
    if (first) {
      (form.elements.namedItem(first.name) as HTMLInputElement).focus();
      return;
    }
    setState("sending");
    setServerError(null);
    try {
      const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? "Could not send the message");
      setState("sent");
    } catch (err) {
      setServerError((err as Error).message);
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <div role="status" className="surface animate-rise flex flex-col items-center gap-4 px-6 py-12 text-center">
        <span className="inline-flex size-16 items-center justify-center rounded-full border border-gold/50 text-gold">
          <Check className="size-8" aria-hidden="true" />
        </span>
        <p className="font-display text-xl font-semibold">Message sent. I&apos;ll reply within a day.</p>
        <button type="button" onClick={() => setState("idle")} className="btn-solid mt-1">Send another</button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
      {fields.map((f) => {
        const props = {
          id: f.name,
          name: f.name,
          placeholder: f.placeholder,
          autoComplete: f.autoComplete,
          "aria-invalid": !!errors[f.name],
          "aria-describedby": errors[f.name] ? `${f.name}-error` : undefined,
        };
        return (
          <div key={f.name} className={cn("grid content-start gap-1.5", f.wide && "sm:col-span-2")}>
            <label htmlFor={f.name} className="text-sm font-medium">{f.label}</label>
            {f.area ? <textarea rows={5} {...props} className={cn(input, "py-2.5")} /> : <input type={f.type ?? "text"} {...props} className={cn(input, "h-11")} />}
            {errors[f.name] ? <p id={`${f.name}-error`} role="alert" className="text-sm text-[oklch(0.86_0.09_25)]">{errors[f.name]}</p> : null}
          </div>
        );
      })}
      {serverError ? (
        <p role="alert" className="rounded-lg border border-[oklch(0.76_0.13_25)]/40 bg-[oklch(0.76_0.13_25)]/10 px-3 py-2 text-sm text-[oklch(0.86_0.09_25)] sm:col-span-2">
          {serverError}. Try again, or email me directly.
        </p>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
        <p className="text-sm text-muted-foreground">Or email me directly. Both reach the same inbox.</p>
        <button type="submit" disabled={sending} aria-busy={sending} className="btn-solid min-w-44 disabled:cursor-wait disabled:opacity-70">
          {sending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Send className="size-4" aria-hidden="true" />}
          {sending ? "Sending" : "Send message"}
        </button>
      </div>
    </form>
  );
}
