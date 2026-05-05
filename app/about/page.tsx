export const metadata = { title: "About — CheeseWatch" };

export default function AboutPage() {
  return (
    <article className="prose max-w-2xl">
      <h1 className="display text-4xl font-extrabold mb-4">About CheeseWatch</h1>
      <p className="text-ink/80">
        CheeseWatch is a consumer price index for cheese. It follows the path from national
        commodity and retail benchmarks to the shelf prices shoppers see in stores.
      </p>
      <p className="text-ink/80 mt-3">
        The goal is not to pretend every store price is known. Verified shelf prices, chain-level
        estimates, benchmark data, and unknowns are labeled separately so you can answer the only
        question that matters: <em>am I getting a fair slice?</em>
      </p>
      <h2 className="display text-2xl font-bold mt-8">Where the data comes from</h2>
      <ul className="list-disc pl-5 space-y-1 text-ink/80">
        <li>National benchmark rows from configured CME/USDA-style feeds when available.</li>
        <li>NYC ZIP boundaries and curated cheese-capable stores for the local beta.</li>
        <li>Verified shelf prices from receipts, audits, community submissions, or explicit CSV imports.</li>
        <li>Estimated chain prices only when they are labeled as estimates.</li>
        <li>Unknown prices left blank rather than filled with guesses.</li>
      </ul>
      <p className="text-xs text-ink/50 mt-6">CheeseWatch is a fan project. Not investment advice. Definitely cheese advice.</p>
    </article>
  );
}
