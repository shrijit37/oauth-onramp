"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { TierPill } from "@/components/ui";
import { countLabel, daysLabel } from "@/lib/utils";

export type LibraryItem = {
  slug: string;
  name: string;
  mark: string;
  accent: string;
  category: string;
  tier: number;
  minutesMin: number;
  minutesMax: number;
  waitLabel: string;
  daysMin: number | null;
  daysMax: number | null;
  managed: "available" | "unavailable" | "unknown";
  summary: string;
};

const filters = [
  { id: "all", label: "All guides" },
  { id: "no-wait", label: "No approval wait" },
  { id: "review", label: "Review needed" },
  { id: "managed", label: "Managed auth" },
] as const;

type Filter = (typeof filters)[number]["id"];

export function LibraryTable({ items }: { items: LibraryItem[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === "no-wait" && item.daysMax !== 0) return false;
      if (filter === "review" && item.tier < 3) return false;
      if (filter === "managed" && item.managed !== "available") return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q)
      );
    });
  }, [filter, items, query]);

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`rounded-full border px-3 py-1.5 text-[12px] transition-colors ${
                filter === item.id
                  ? "border-ink bg-ink text-paper"
                  : "border-ink/20 bg-paper text-muted hover:border-ink/50 hover:text-ink"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Filter by app or category"
          className="h-9 w-full rounded-sm border border-ink/20 bg-paper px-3 text-[12px] outline-none placeholder:text-muted/60 focus:border-ink sm:w-56"
        />
      </div>

      <div className="mt-4 overflow-hidden rounded-sm border border-ink/25">
        <div className="hidden grid-cols-[minmax(180px,1.4fr)_1fr_120px_160px_120px_30px] gap-3 border-b border-ink/20 bg-paper-2/70 px-4 py-2.5 font-mono text-[9px] uppercase tracking-[0.1em] text-muted lg:grid">
          <span>App</span>
          <span>Verdict</span>
          <span>Hands-on</span>
          <span>Provider wait</span>
          <span>Managed</span>
          <span />
        </div>
        {filtered.length === 0 ? (
          <div className="bg-paper px-4 py-12 text-center">
            <p className="text-sm font-medium">No guide matches that filter.</p>
            <p className="mt-1 text-[12px] text-muted">
              Try the live research agent for an app that is not in the library yet.
            </p>
            <Link href="/research" className="link-arrow mt-3 inline-flex text-sm">
              Research an app <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          filtered.map((item) => (
            <Link
              key={item.slug}
              href={`/guides/${item.slug}`}
              className="group grid gap-3 border-b border-ink/12 bg-paper px-4 py-4 transition-colors last:border-b-0 hover:bg-paper-2/60 lg:grid-cols-[minmax(180px,1.4fr)_1fr_120px_160px_120px_30px] lg:items-center"
            >
              <div className="flex items-center gap-3">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[3px] font-mono text-[10px] font-semibold text-white"
                  style={{ backgroundColor: item.accent }}
                  aria-hidden
                >
                  {item.mark}
                </span>
                <div>
                  <p className="text-sm font-semibold leading-tight">{item.name}</p>
                  <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-muted">
                    {item.category}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <TierPill tier={item.tier} className="text-[9px]" />
                <span className="text-[11px] text-muted lg:hidden">{item.waitLabel}</span>
              </div>
              <p className="font-mono text-[12px] tabular">
                {countLabel(item.minutesMin, item.minutesMax)}
              </p>
              <div>
                <p className="font-mono text-[12px] tabular">
                  {daysLabel(item.daysMin, item.daysMax)}
                </p>
                <p className="mt-0.5 text-[10px] leading-tight text-muted">{item.waitLabel}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    item.managed === "available"
                      ? "bg-[#2c7a4b]"
                      : item.managed === "unavailable"
                        ? "bg-[#a92c22]"
                        : "bg-muted"
                  }`}
                />
                <span className="text-[11px] capitalize text-muted">{item.managed}</span>
              </div>
              <ArrowUpRight className="hidden h-4 w-4 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink lg:block" />
            </Link>
          ))
        )}
      </div>
      <p className="mt-2 text-[11px] text-muted">
        {filtered.length} of {items.length} curated guides. “Provider wait” is approval
        time, not your build time.
      </p>
    </div>
  );
}
