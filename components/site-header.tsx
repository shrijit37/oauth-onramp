import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-ink/15 bg-paper/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="group flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-[3px] bg-ink font-mono text-[11px] font-semibold text-lime transition-transform group-hover:-rotate-3">
            O↗
          </span>
          <span className="flex items-baseline gap-2">
            <span className="text-[15px] font-semibold tracking-tight">OAuth Onramp</span>
            <span className="eyebrow hidden text-muted sm:inline">field guide</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1 text-sm sm:gap-2">
          <Link
            href="/#library"
            className="hidden rounded-full px-3 py-2 text-muted transition-colors hover:bg-paper-2 hover:text-ink sm:block"
          >
            Library
          </Link>
          <Link
            href="/method"
            className="hidden rounded-full px-3 py-2 text-muted transition-colors hover:bg-paper-2 hover:text-ink sm:block"
          >
            Method
          </Link>
          <Link
            href="/research"
            className="rounded-full border border-ink bg-ink px-4 py-2 text-sm font-medium text-paper transition-colors hover:bg-lime hover:text-ink"
          >
            Research an app
          </Link>
        </nav>
      </div>
    </header>
  );
}
