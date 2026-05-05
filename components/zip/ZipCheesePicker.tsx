"use client";

import { useRouter } from "next/navigation";
import type { Cheese } from "@/lib/types";

export function ZipCheesePicker({
  zip,
  cheeses,
  selectedSlug,
}: {
  zip: string;
  cheeses: Cheese[];
  selectedSlug: string;
}) {
  const router = useRouter();
  return (
    <label className="flex flex-col sm:flex-row sm:items-center gap-2 text-sm font-medium">
      <span className="text-ink/70 whitespace-nowrap">Cheese market</span>
      <select
        className="rounded-full border border-ink/15 bg-whey px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-cheddar min-w-[12rem]"
        value={selectedSlug}
        onChange={(e) => router.push(`/zip/${zip}?cheese=${encodeURIComponent(e.target.value)}`)}
      >
        {cheeses.map((c) => (
          <option key={c.id} value={c.slug}>
            {c.emoji} {c.display_name}
          </option>
        ))}
      </select>
    </label>
  );
}
