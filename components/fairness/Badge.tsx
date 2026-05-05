import { cn } from "@/lib/utils";
import { fairnessMeta } from "@/lib/pricing/fairness";
import type { Fairness } from "@/lib/types";

export function FairnessBadge({
  fairness,
  className,
  size = "sm",
}: {
  fairness: Fairness;
  className?: string;
  size?: "sm" | "lg";
}) {
  const meta = fairnessMeta[fairness];
  return (
    <span
      className={cn(
        "chip",
        meta.chip,
        size === "lg" && "text-sm px-3 py-1.5",
        className,
      )}
    >
      <span aria-hidden>{meta.emoji}</span>
      <span>{meta.label}</span>
    </span>
  );
}
