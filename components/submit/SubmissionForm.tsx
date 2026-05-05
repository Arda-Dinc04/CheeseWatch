"use client";

import { useState } from "react";
import type { Cheese, Store } from "@/lib/types";

export function SubmissionForm({
  cheeses,
  stores,
}: {
  cheeses: Cheese[];
  stores: Store[];
}) {
  const [storeId, setStoreId] = useState(stores[0]?.id ?? "");
  const [cheeseId, setCheeseId] = useState(cheeses[0]?.id ?? "");
  const [price, setPrice] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "ok" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("submitting");
    setMessage(null);
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          store_id: storeId,
          cheese_id: cheeseId,
          price_usd_lb: Number(price),
          notes: notes || null,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Submission failed");
      setStatus("ok");
      setMessage("Logged. Thanks for keeping the market honest. 🧀");
      setPrice("");
      setNotes("");
    } catch (err) {
      setStatus("error");
      setMessage(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  return (
    <form onSubmit={submit} className="card flex flex-col gap-4 max-w-xl">
      <Field label="Store">
        <select
          value={storeId}
          onChange={(e) => setStoreId(e.target.value)}
          className="rounded-xl border border-ink/15 bg-whey px-3 py-2 text-sm"
        >
          {stores.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} {s.city ? `· ${s.city}, ${s.state}` : ""}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Cheese">
        <select
          value={cheeseId}
          onChange={(e) => setCheeseId(e.target.value)}
          className="rounded-xl border border-ink/15 bg-whey px-3 py-2 text-sm"
        >
          {cheeses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.emoji} {c.display_name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Price ($ per lb)">
        <input
          inputMode="decimal"
          required
          placeholder="e.g. 8.99"
          value={price}
          onChange={(e) => setPrice(e.target.value.replace(/[^\d.]/g, ""))}
          className="rounded-xl border border-ink/15 bg-whey px-3 py-2 text-sm"
        />
      </Field>
      <Field label="Notes (optional)">
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder="Anything we should know? Sale price? Cut from a wheel?"
          className="rounded-xl border border-ink/15 bg-whey px-3 py-2 text-sm"
        />
      </Field>
      <button
        type="submit"
        disabled={status === "submitting" || !price}
        className="rounded-full bg-ink text-whey px-5 py-2.5 font-semibold disabled:opacity-50 hover:bg-cheddar transition"
      >
        {status === "submitting" ? "Submitting…" : "Submit price"}
      </button>
      {message ? (
        <p className={status === "error" ? "text-cheddar text-sm" : "text-emerald-700 text-sm"}>
          {message}
        </p>
      ) : null}
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-ink/80">{label}</span>
      {children}
    </label>
  );
}
