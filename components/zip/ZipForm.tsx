"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ZipForm({ size = "md" }: { size?: "md" | "lg" }) {
  const router = useRouter();
  const [zip, setZip] = useState("");
  const [busy, setBusy] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{5}$/.test(zip)) return;
    setBusy(true);
    router.push(`/map?zip=${zip}&cheese=cheddar-block`);
  }

  const isLarge = size === "lg";

  return (
    <form onSubmit={submit} className={isLarge ? "flex flex-col sm:flex-row gap-3" : "flex gap-2"}>
      <input
        inputMode="numeric"
        pattern="\d{5}"
        maxLength={5}
        placeholder="Your zip code"
        value={zip}
        onChange={(e) => setZip(e.target.value.replace(/\D/g, "").slice(0, 5))}
        className={
          "rounded-full border border-ink/15 bg-whey px-5 outline-none focus:ring-2 focus:ring-butter " +
          (isLarge ? "py-3 text-lg flex-1" : "py-2")
        }
      />
      <button
        disabled={busy || zip.length !== 5}
        className={
          "rounded-full bg-ink text-whey font-semibold disabled:opacity-50 hover:bg-cheddar transition " +
          (isLarge ? "px-6 py-3 text-lg" : "px-5 py-2 text-sm")
        }
      >
        {busy ? "Checking…" : "Check my stores"}
      </button>
    </form>
  );
}
