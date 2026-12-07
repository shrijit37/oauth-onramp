import Link from "next/link";
import { ArrowRight, ArrowUpRight, CheckCircle2, CircleDashed, FileCheck2, Quote } from "lucide-react";
import { guides, libraryStats } from "@/data/guides";
import { HomeSearch } from "@/components/home-search";
import { LibraryTable, type LibraryItem } from "@/components/library-table";
import { EvidenceTagPill } from "@/components/ui";
import { tagDescriptions } from "@/lib/schema";

const items: LibraryItem[] = guides.map((guide) => ({
  slug: guide.slug,
  name: guide.app.name,
  mark: guide.app.mark,
  accent: guide.app.accent,
  category: guide.app.category,
  tier: guide.decision.tier,
  minutesMin: guide.decision.yourTime.minutesMin,
  minutesMax: guide.decision.yourTime.minutesMax,
  waitLabel: guide.decision.providerWait.label,
  daysMin: guide.decision.providerWait.daysMin,
  daysMax: guide.decision.providerWait.daysMax,
  managed: guide.decision.managedAuth.status,
  summary: guide.summary.text,
}));

const reviewGates = guides.filter((guide) => guide.decision.tier >= 3).length;

export default function Home() {
  return (
    <div>
      <section className="paper-texture border-b border-ink/15">
        <div className="mx-auto grid w-full max-w-6xl gap-12 px-5 pb-12 pt-12 sm:px-8 sm:pt-16 lg:grid-cols-[1.25fr_0.75fr] lg:items-start lg:pb-16">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-lime ring-1 ring-ink" />
              <p className="eyebrow text-muted">OAuth setup, without the guesswork</p>
            </div>
            <h1 className="display mt-5 max-w-3xl text-[52px] leading-[0.95] sm:text-[72px] lg:text-[82px]">
              Know what it takes to get your users{" "}
              <span className="relative inline-block">
                <span className="relative z-10">connected.</span>
                <span className="absolute inset-x-0 bottom-1 z-0 h-4 -rotate-1 bg-lime/80" />
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-ink/75">
              Before you write an OAuth flow, find out whether you need your own app,
              how much of the setup is yours, and how long the provider will make you
              wait. Five real guides. One live agent for everything else.
            </p>

            <HomeSearch />

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] text-muted">
              <span className="flex items-center gap-1.5">
                <Quote className="h-3.5 w-3.5" />
                Every sourced claim carries a quote
              </span>
              <span className="flex items-center gap-1.5">
                <FileCheck2 className="h-3.5 w-3.5" />
                Quotes checked against fetched pages
              </span>
              <span className="flex items-center gap-1.5">
                <CircleDashed className="h-3.5 w-3.5" />
                Unknowns stay unknown
              </span>
            </div>
          </div>

          <aside className="hard-card relative bg-paper">
            <div className="flex items-center justify-between border-b border-ink/15 px-4 py-2.5">
              <p className="eyebrow text-muted">The 60-second answer</p>
              <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">Read me first</span>
            </div>
            <div className="divide-y divide-ink/12">
              <div className="px-4 py-4">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 font-mono text-[10px] text-muted">01</span>
                  <div>
                    <p className="text-[13px] font-semibold">Do you even need your own OAuth app?</p>
                    <p className="mt-1 text-[12px] leading-relaxed text-muted">
                      Usually not. {libraryStats.managed} of {libraryStats.guides} apps here have a
                      managed-auth path. Starting there can remove the provider console from your week.
                    </p>
                  </div>
                </div>
              </div>
              <div className="px-4 py-4">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 font-mono text-[10px] text-muted">02</span>
                  <div>
                    <p className="text-[13px] font-semibold">Internal and public are different doors.</p>
                    <p className="mt-1 text-[12px] leading-relaxed text-muted">
                      Internal use is often self-serve. Public distribution can mean a marketplace
                      review, verification, or a security assessment. Mixing them up creates fake deadlines.
                    </p>
                  </div>
                </div>
              </div>
              <div className="px-4 py-4">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 font-mono text-[10px] text-muted">03</span>
                  <div>
                    <p className="text-[13px] font-semibold">Your time is not the wait.</p>
                    <p className="mt-1 text-[12px] leading-relaxed text-muted">
                      A 20-minute form can sit behind a 10-week review. The guides show both numbers,
                      side by side, before you commit.
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-ink px-4 py-3 text-paper">
              <p className="font-mono text-[10px] leading-relaxed">
                {reviewGates} of {libraryStats.guides} guides have a provider review gate before public launch.
              </p>
            </div>
          </aside>
        </div>
      </section>

      <section className="border-b border-ink/15 bg-paper-2/50">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-2 divide-x divide-ink/15 px-5 sm:grid-cols-4 sm:px-8">
          {[
            [String(libraryStats.guides), "curated guides"],
            [String(libraryStats.sources), "primary sources"],
            [String(libraryStats.claims), "claims in the ledger"],
            ["100%", "sourced quotes checked"],
          ].map(([value, label]) => (
            <div key={label} className="px-4 py-5 first:pl-0">
              <p className="display text-3xl tabular">{value}</p>
              <p className="eyebrow mt-1 text-[9px] text-muted">{label}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="library" className="mx-auto w-full max-w-6xl scroll-mt-20 px-5 py-14 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-muted">The library</p>
            <h2 className="display mt-2 text-4xl leading-tight sm:text-5xl">
              Five apps. Five kinds of friction.
            </h2>
            <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-muted">
              GitHub is a ten-minute registration. Slack has a ten-week marketplace queue.
              Gmail needs a security assessment. HubSpot has a scope-category trap.
              Linear hides distribution behind one switch.
            </p>
          </div>
          <Link
            href="/research"
            className="group inline-flex items-center gap-2 rounded-full border border-ink bg-paper px-4 py-2 text-sm font-medium transition-colors hover:bg-lime"
          >
            Generate a guide for any app
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </div>
        <div className="mt-7">
          <LibraryTable items={items} />
        </div>
      </section>

      <section className="border-y border-ink/15 bg-paper-2/40">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-14 sm:px-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="eyebrow text-muted">The evidence contract</p>
            <h2 className="display mt-2 text-4xl leading-tight">
              Receipts, not confident prose.
            </h2>
            <p className="mt-4 max-w-md text-[14px] leading-relaxed text-muted">
              A guide is only useful if you can tell which parts are verified and which
              are a best guess. Every claim is tagged, and every sourced claim has a
              literal quote from a fetched page.
            </p>
            <Link href="/method" className="link-arrow mt-5 inline-flex text-sm font-medium">
              Read the method and limitations <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-px overflow-hidden border border-ink/20 bg-ink/15 sm:grid-cols-2">
            {(["tested", "sourced", "reported", "inferred", "unknown"] as const).map((tag, index) => (
              <div
                key={tag}
                className={`bg-paper p-4 ${index === 4 ? "sm:col-span-2" : ""}`}
              >
                <EvidenceTagPill tag={tag} />
                <p className="mt-2 text-[12px] leading-relaxed text-muted">
                  {tagDescriptions[tag]}
                </p>
              </div>
            ))}
            <div className="flex items-center gap-2 bg-lime/60 p-4">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <p className="text-[12px] font-medium leading-relaxed">
                The quote checker re-fetches each source and fails the build if a quote is not on the page.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          {[
            {
              kicker: "01 · Research",
              title: "Official docs first",
              body: "We start with the provider's own developer docs, then use Composio's toolkit page for the managed-auth status and setup path. Community posts can only ever be reported, never sourced.",
            },
            {
              kicker: "02 · Decide",
              title: "Separate effort from waiting",
              body: "Hands-on setup and provider approval are tracked as separate numbers. Internal use and public distribution are given separate answers, because they usually have different gates.",
            },
            {
              kicker: "03 · Hand off",
              title: "Say what the agent cannot do",
              body: "Every step is marked you, agent, or either. Console logins, credential generation and provider verification stay with a human. Code, URLs and checks can be delegated.",
            },
          ].map((item) => (
            <div key={item.kicker} className="border-t-2 border-ink pt-4">
              <p className="eyebrow text-muted">{item.kicker}</p>
              <h3 className="display mt-2 text-2xl">{item.title}</h3>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">{item.body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
