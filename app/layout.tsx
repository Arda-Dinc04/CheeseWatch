import type { Metadata } from "next";
import Link from "next/link";
import { FeedMapTabs } from "@/components/nav/FeedMapTabs";
import { getDataBackendLabel } from "@/lib/supabase/dataBackendLabel";
import "./globals.css";

export const metadata: Metadata = {
  title: "CheeseWatch — trusted cheese price index",
  description:
    "Track cheese prices from commodity benchmarks to grocery shelf prices, with verified, estimated, and unknown data clearly labeled.",
  openGraph: {
    title: "CheeseWatch",
    description: "A consumer cheese price index from national benchmarks to local shelf prices.",
    type: "website",
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const backendLabel = await getDataBackendLabel();

  return (
    <html lang="en">
      <body>
        <header className="border-b border-ink/10 bg-cream/80 backdrop-blur sticky top-0 z-30">
          <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-5">
              <Link href="/" className="flex shrink-0 items-center gap-2 group">
                <span className="text-2xl">🧀</span>
                <span className="display text-xl font-extrabold tracking-tight group-hover:text-cheddar transition">
                  CheeseWatch
                </span>
              </Link>
              <FeedMapTabs />
            </div>
            <div className="flex items-center gap-1 text-sm">
              <NavLink href="/submit">Submit price</NavLink>
              <NavLink href="/goal">Goal</NavLink>
              <NavLink href="/agent">Agent</NavLink>
              <NavLink href="/about">About</NavLink>
            </div>
          </nav>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 py-12 text-xs text-ink/60">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                Cheese price index for consumers. Benchmarks, verified shelf prices, estimates, and unknowns stay labeled.
              </span>
              <span>v0.1</span>
            </div>
            <p className="text-ink/50 leading-relaxed max-w-prose">{backendLabel}</p>
          </div>
        </footer>
      </body>
    </html>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="rounded-full px-3 py-1.5 hover:bg-butter/30 transition"
    >
      {children}
    </Link>
  );
}
