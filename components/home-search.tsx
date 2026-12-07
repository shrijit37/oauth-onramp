"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Search } from "lucide-react";

const examples = ["Figma", "Airtable", "Zendesk"];

export function HomeSearch() {
  const router = useRouter();
  const [value, setValue] = useState("");

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const input = value.trim();
    if (!input) {
      router.push("/research");
      return;
    }
    router.push(`/research?app=${encodeURIComponent(input)}`);
  }

  return (
    <div className="mt-8">
      <form
        onSubmit={submit}
        className="flex flex-col gap-2 rounded-sm border border-ink bg-paper p-2 shadow-[4px_4px_0_rgba(23,22,16,0.12)] sm:flex-row sm:items-center"
      >
        <label htmlFor="app-search" className="sr-only">
          App name or website
        </label>
        <div className="flex flex-1 items-center gap-2 px-2">
          <Search className="h-4 w-4 shrink-0 text-muted" />
          <input
            id="app-search"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="Try Figma, Ramp, or https://linear.app"
            className="h-11 w-full bg-transparent text-[15px] outline-none placeholder:text-muted/70"
            autoComplete="off"
          />
        </div>
        <button
          type="submit"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-sm bg-ink px-5 text-sm font-medium text-paper transition-colors hover:bg-lime hover:text-ink"
        >
          Research live
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px] text-muted">
        <span className="font-mono text-[10px] uppercase tracking-[0.1em]">No guide yet?</span>
        {examples.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => router.push(`/research?app=${encodeURIComponent(example)}`)}
            className="rounded-full border border-ink/20 bg-paper px-2.5 py-1 text-[11px] transition-colors hover:border-ink hover:bg-paper-2"
          >
            {example}
          </button>
        ))}
        <span className="hidden text-[11px] sm:inline">
          The agent reads official docs and builds an evidence-tagged draft.
        </span>
      </div>
    </div>
  );
}
