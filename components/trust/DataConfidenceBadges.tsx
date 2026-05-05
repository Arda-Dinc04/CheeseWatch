const BADGES = [
  {
    label: "Benchmark",
    body: "National series from configured wholesale/retail feeds, or marked as demo when feeds are absent.",
    className: "bg-ink text-whey border-ink",
  },
  {
    label: "Verified shelf price",
    body: "Store-level price from receipt, manual audit, or explicit CSV import.",
    className: "bg-emerald-100 text-emerald-900 border-emerald-200",
  },
  {
    label: "Estimated chain price",
    body: "A chain-level audit applied to matching locations, never treated as exact.",
    className: "bg-amber-100 text-amber-900 border-amber-200",
  },
  {
    label: "Unknown",
    body: "We leave gaps visible when a price is not verified or estimated.",
    className: "bg-whey text-ink/70 border-ink/15",
  },
];

export function DataConfidenceBadges() {
  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {BADGES.map((badge) => (
        <div key={badge.label} className="rounded-lg border border-ink/10 bg-whey/80 p-3">
          <span className={`chip ${badge.className}`}>{badge.label}</span>
          <p className="mt-2 text-xs leading-relaxed text-ink/60">{badge.body}</p>
        </div>
      ))}
    </section>
  );
}
