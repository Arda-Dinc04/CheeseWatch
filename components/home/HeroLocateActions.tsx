"use client";

import { useRouter } from "next/navigation";
import { ZipForm } from "@/components/zip/ZipForm";

export function HeroLocateActions() {
  const router = useRouter();

  return (
    <div className="space-y-3 max-w-xl mx-auto">
      <ZipForm size="lg" />
      <p className="text-center text-xs text-ink/45 uppercase tracking-wide">or</p>
      <button
        type="button"
        onClick={() => router.push("/map")}
        className="w-full rounded-full border-2 border-ink/20 bg-whey px-6 py-3 text-lg font-semibold text-ink shadow-sm hover:border-cheddar hover:bg-butter/30 transition flex items-center justify-center gap-2"
      >
        <span aria-hidden>📍</span>
        Open local shelf map
      </button>
      <p className="text-xs text-ink/50 text-center px-2">
        ZIP search opens the NYC beta map. Location search still works for nearby cheese-capable stores.
      </p>
    </div>
  );
}
