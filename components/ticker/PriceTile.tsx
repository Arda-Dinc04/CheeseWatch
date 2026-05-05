"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Sparkline } from "./Sparkline";
import { cn, formatPct, formatUsd } from "@/lib/utils";
import type { CheeseSlug } from "@/lib/types";

type Props = {
  slug: CheeseSlug;
  name: string;
  emoji: string;
  price: number;
  deltaPct: number;
  series: number[];
  quote?: string;
  /** When provided, the tile becomes a button that calls this. Otherwise it links to /cheese/[slug]. */
  onSelect?: (slug: CheeseSlug) => void;
  selected?: boolean;
};

export function PriceTile({
  slug,
  name,
  emoji,
  price,
  deltaPct,
  series,
  quote,
  onSelect,
  selected,
}: Props) {
  const positive = deltaPct >= 0;
  const inner = (
    <>
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl leading-none">{emoji}</span>
            <h3 className="display text-lg font-semibold leading-tight">{name}</h3>
          </div>
          <p className="mt-2 text-3xl font-bold tracking-tight tabular-nums">{formatUsd(price)}</p>
          <p className="text-xs text-ink/60">per lb · benchmark</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span
            className={
              "chip " +
              (positive
                ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                : "bg-red-100 text-red-800 border-red-200")
            }
          >
            {positive ? "▲" : "▼"} {formatPct(deltaPct)}
          </span>
          <Sparkline values={series} positive={positive} />
        </div>
      </div>
      {quote ? <p className="text-sm italic text-ink/70 border-t border-ink/5 pt-2 mt-2">{quote}</p> : null}
    </>
  );

  const baseClass = cn(
    "card flex flex-col text-left w-full hover:-translate-y-0.5 transition will-change-transform",
    selected && "ring-2 ring-cheddar/60 shadow-[0_0_0_4px_rgba(192,57,43,0.08)]",
  );

  const animationProps = {
    initial: { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.4, ease: "easeOut" as const },
  };

  if (onSelect) {
    return (
      <motion.button {...animationProps} type="button" onClick={() => onSelect(slug)} className={baseClass}>
        {inner}
      </motion.button>
    );
  }

  return (
    <motion.div {...animationProps} className={baseClass}>
      <Link href={`/cheese/${slug}`} className="contents">
        {inner}
      </Link>
    </motion.div>
  );
}
