import Link from "next/link";

export default function NotFound() {
  return (
    <div className="text-center py-24 space-y-4">
      <p className="text-6xl">🧀</p>
      <h1 className="display text-4xl font-extrabold">This wedge has gone missing.</h1>
      <p className="text-ink/60">404 — couldn't find that cheese.</p>
      <Link href="/" className="inline-block rounded-full bg-ink text-whey px-5 py-2 font-semibold hover:bg-cheddar transition">
        Back to the ticker
      </Link>
    </div>
  );
}
