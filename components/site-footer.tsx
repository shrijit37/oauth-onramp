import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-ink/15 bg-paper-2/60">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-[3px] bg-ink font-mono text-[10px] font-semibold text-lime">
              O↗
            </span>
            <span className="font-semibold">OAuth Onramp</span>
          </div>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
            A field guide to OAuth app setup. It separates your hands-on time from
            the provider&apos;s approval wait, and tags every claim with how we know it.
          </p>
          <p className="eyebrow mt-5 text-muted">Built December 2026 · Composio APM take-home</p>
        </div>
        <div>
          <p className="eyebrow text-muted">Explore</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/#library" className="link-arrow">Guide library</Link></li>
            <li><Link href="/research" className="link-arrow">Live research agent</Link></li>
            <li><Link href="/method" className="link-arrow">Method &amp; limitations</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow text-muted">The rule</p>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Sourced means a fetched page contains the quote. Unknown means we could not
            verify it. We do not turn a search snippet into a fact.
          </p>
          <p className="mt-4 font-mono text-[11px] text-muted">
            No credentials are stored in this project.
          </p>
        </div>
      </div>
    </footer>
  );
}
