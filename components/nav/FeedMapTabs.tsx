"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

function isFeedRoute(pathname: string) {
  if (pathname === "/") return true;
  if (pathname.startsWith("/zip/")) return true;
  if (pathname.startsWith("/cheese/")) return true;
  return false;
}

export function FeedMapTabs() {
  const pathname = usePathname() ?? "";
  const feedActive = isFeedRoute(pathname);
  const mapActive = pathname.startsWith("/map");

  return (
    <div className="flex rounded-full bg-ink/5 p-1 text-sm font-medium">
      <Link
        href="/"
        className={cn(
          "rounded-full px-4 py-1.5 transition whitespace-nowrap",
          feedActive ? "bg-ink text-whey shadow-sm" : "text-ink/65 hover:text-ink hover:bg-butter/20",
        )}
        aria-current={feedActive ? "page" : undefined}
      >
        Feed
      </Link>
      <Link
        href="/map"
        className={cn(
          "rounded-full px-4 py-1.5 transition whitespace-nowrap",
          mapActive ? "bg-ink text-whey shadow-sm" : "text-ink/65 hover:text-ink hover:bg-butter/20",
        )}
        aria-current={mapActive ? "page" : undefined}
      >
        Map
      </Link>
    </div>
  );
}
