"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, ArrowRight, CheckCircle2, CircleDashed, Loader2, Search, XCircle } from "lucide-react";
import LZString from "lz-string";
import type { Guide, Source } from "@/lib/schema";
import { isGuide } from "@/lib/schema";
import type { ResearchEvent } from "@/lib/research/types";
import { GuideView } from "@/components/guide-view";

type Step = { id: string; label: string; status: "start" | "done" | "warn"; detail?: string };

const EXAMPLES = ["Figma", "Airtable", "Zendesk", "Notion", "https://linear.app"];

function encodeGuide(guide: Guide): string | null {
  try {
    const encoded = LZString.compressToEncodedURIComponent(JSON.stringify(guide));
    return encoded.length <= 16000 ? encoded : null;
  } catch {
    return null;
  }
}

function decodeGuide(value: string): Guide | null {
  try {
    const json = LZString.decompressFromEncodedURIComponent(value);
    if (!json) return null;
    const parsed = JSON.parse(json) as unknown;
    return isGuide(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function ResearchClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialApp = searchParams.get("app") ?? "";
  const [value, setValue] = useState(initialApp);
  const [steps, setSteps] = useState<Step[]>([]);
  const [sources, setSources] = useState<Source[]>([]);
  const [guide, setGuide] = useState<Guide | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [sharedFromLink, setSharedFromLink] = useState(false);
  const startedRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  const run = useCallback(async (appName: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setSteps([]);
    setSources([]);
    setGuide(null);
    setError(null);
    setSharedFromLink(false);
    setRunning(true);
    try {
      const res = await fetch("/api/research", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ app: appName }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) throw new Error(`Research request failed (${res.status}).`);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { done, value: chunk } = await reader.read();
        buffer += decoder.decode(chunk ?? new Uint8Array(), { stream: !done });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          let event: ResearchEvent;
          try {
            event = JSON.parse(line) as ResearchEvent;
          } catch {
            continue;
          }
          if (event.type === "step") {
            setSteps((prev) => {
              const existing = prev.findIndex((step) => step.id === event.id);
              const next: Step = { id: event.id, label: event.label, status: event.status, detail: event.detail };
              if (existing >= 0) {
                const copy = [...prev];
                copy[existing] = next;
                return copy;
              }
              return [...prev, next];
            });
          } else if (event.type === "source") {
            setSources((prev) => (prev.some((source) => source.id === event.source.id) ? prev : [...prev, event.source]));
          } else if (event.type === "guide") {
            setGuide(event.guide);
            const encoded = encodeGuide(event.guide);
            if (encoded) {
              window.history.replaceState(null, "", `#g=${encoded}`);
            }
          } else if (event.type === "error") {
            setError(event.message);
          }
        }
        if (done) break;
      }
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") {
        setError(err instanceof Error ? err.message : "Research failed.");
      }
    } finally {
      setRunning(false);
    }
  }, []);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    // Defer to a microtask: reading the URL fragment / starting research is
    // synchronising with an external system, not render state.
    void Promise.resolve().then(() => {
      const hash = window.location.hash;
      if (hash.startsWith("#g=")) {
        const decoded = decodeGuide(hash.slice(3));
        if (decoded) {
          setGuide(decoded);
          setSharedFromLink(true);
          setSteps([{ id: "shared", label: "Loaded a shared guide from the link", status: "done" }]);
          return;
        }
      }
      const app = searchParams.get("app")?.trim();
      if (app) {
        void run(app);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const appName = value.trim();
    if (!appName || running) return;
    router.replace(`/research?app=${encodeURIComponent(appName)}`, { scroll: false });
    void run(appName);
  }

  if (guide) {
    return (
      <div>
        <div className="mx-auto w-full max-w-6xl px-5 pt-6 sm:px-8">
          <button
            type="button"
            onClick={() => {
              setGuide(null);
              setSteps([]);
              setSources([]);
              setSharedFromLink(false);
              window.history.replaceState(null, "", "/research");
              router.refresh();
            }}
            className="link-arrow text-sm"
          >
            ← Research a different app
          </button>
          {sharedFromLink ? (
            <p className="mt-3 max-w-2xl text-[12px] leading-relaxed text-muted">
              This guide travelled inside the URL. It was generated earlier and is shown exactly as shared — re-run research to refresh it against live docs.
            </p>
          ) : null}
        </div>
        <GuideView guide={guide} live shareUrl={typeof window !== "undefined" ? window.location.href : undefined} />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-5 pb-4 pt-10 sm:px-8 sm:pt-14">
      <p className="eyebrow text-muted">Live research agent</p>
      <h1 className="display mt-2 max-w-3xl text-5xl leading-[0.98] sm:text-6xl">
        Any app. A guide in about a minute.
      </h1>
      <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-ink/75">
        Give it a name or a website. The agent searches for the provider&apos;s own OAuth
        documentation, reads it, extracts claims as literal quotes, and builds an
        evidence-tagged draft. No API keys, no invented facts: what it cannot find, it
        marks unknown.
      </p>

      <form
        onSubmit={submit}
        className="mt-8 flex flex-col gap-2 rounded-sm border border-ink bg-paper p-2 shadow-[4px_4px_0_rgba(23,22,16,0.12)] sm:flex-row sm:items-center"
      >
        <label htmlFor="research-app" className="sr-only">App name or website</label>
        <div className="flex flex-1 items-center gap-2 px-2">
          <Search className="h-4 w-4 shrink-0 text-muted" />
          <input
            id="research-app"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="Try Figma, Ramp, or https://linear.app"
            className="h-11 w-full bg-transparent text-[15px] outline-none placeholder:text-muted/70"
            autoComplete="off"
          />
        </div>
        <button
          type="submit"
          disabled={running || !value.trim()}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-sm bg-ink px-5 text-sm font-medium text-paper transition-colors hover:bg-lime hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
        >
          {running ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {running ? "Researching…" : "Research live"}
          {!running ? <ArrowRight className="h-4 w-4" /> : null}
        </button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px] text-muted">
        <span className="font-mono text-[10px] uppercase tracking-[0.1em]">Try</span>
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            disabled={running}
            onClick={() => {
              setValue(example);
              router.replace(`/research?app=${encodeURIComponent(example)}`, { scroll: false });
              void run(example);
            }}
            className="rounded-full border border-ink/20 bg-paper px-2.5 py-1 text-[11px] transition-colors hover:border-ink hover:bg-paper-2 disabled:opacity-40"
          >
            {example}
          </button>
        ))}
      </div>

      {(steps.length > 0 || sources.length > 0 || error) && (
        <div className="mt-10 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <section className="border border-ink/20 bg-paper">
            <div className="border-b border-ink/15 px-4 py-2.5">
              <p className="eyebrow text-muted">What the agent is doing</p>
            </div>
            <ol className="divide-y divide-ink/10">
              {steps.map((step) => (
                <li key={step.id} className="flex items-start gap-3 px-4 py-3">
                  {step.status === "start" ? (
                    <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-muted" />
                  ) : step.status === "done" ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2c7a4b]" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#b07a10]" />
                  )}
                  <div>
                    <p className="text-sm font-medium leading-snug">{step.label}</p>
                    {step.detail ? <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{step.detail}</p> : null}
                  </div>
                </li>
              ))}
              {running ? (
                <li className="flex items-center gap-3 px-4 py-3 text-[12px] text-muted">
                  <CircleDashed className="h-4 w-4 animate-pulse" />
                  Reading pages and extracting quotes — this can take 20–60 seconds for obscure apps.
                </li>
              ) : null}
            </ol>
            {error ? (
              <div className="flex items-start gap-2.5 border-t border-[#c9837b] bg-[#f7e3e0] px-4 py-3">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#a92c22]" />
                <p className="text-[13px] leading-relaxed">{error}</p>
              </div>
            ) : null}
          </section>

          <aside className="h-fit border border-ink/20 bg-paper">
            <div className="border-b border-ink/15 px-4 py-2.5">
              <p className="eyebrow text-muted">Sources fetched ({sources.length})</p>
            </div>
            {sources.length === 0 ? (
              <p className="px-4 py-4 text-[12px] leading-relaxed text-muted">
                Pages appear here as the agent reads them. Only fetched pages can back a
                “sourced” claim.
              </p>
            ) : (
              <ul className="divide-y divide-ink/10">
                {sources.map((source) => (
                  <li key={source.id} className="px-4 py-2.5">
                    <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-[12px] font-medium leading-snug hover:underline">
                      {source.title}
                    </a>
                    <p className="mt-0.5 break-all font-mono text-[9px] text-muted">{source.url}</p>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      )}

      <div className="mt-10 grid gap-4 border-t border-ink/20 pt-6 text-[12px] leading-relaxed text-muted md:grid-cols-3">
        <p><span className="font-semibold text-ink">Extractive, not generative.</span> Claims are sentences copied from fetched pages. If a sentence is not on the page, it cannot be marked sourced.</p>
        <p><span className="font-semibold text-ink">Unreviewed by design.</span> Live guides are labelled as drafts. The five library guides are human-curated and stricter.</p>
        <p><span className="font-semibold text-ink">No credentials stored.</span> Research only reads public documentation. Nothing you type is saved server-side.</p>
      </div>
    </div>
  );
}
