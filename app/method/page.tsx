import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FlaskConical, FileSearch, Scale, TriangleAlert } from "lucide-react";
import { guides } from "@/data/guides";
import { tagDescriptions, tagLabels } from "@/lib/schema";
import { EvidenceTagPill, SectionHead } from "@/components/ui";

export const metadata: Metadata = {
  title: "Method & limitations",
  description:
    "How OAuth Onramp guides are researched, what the evidence tags mean, what we tested live, and what we could not verify.",
};

const TAGS = ["tested", "sourced", "reported", "inferred", "unknown"] as const;

export default function MethodPage() {
  const sourceCount = guides.reduce((total, guide) => total + guide.sources.length, 0);
  return (
    <div className="mx-auto w-full max-w-6xl px-5 pb-4 pt-10 sm:px-8 sm:pt-14">
      <p className="eyebrow text-muted">Method &amp; limitations</p>
      <h1 className="display mt-2 max-w-3xl text-5xl leading-[0.98] sm:text-6xl">
        How we know what we claim.
      </h1>
      <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-ink/75">
        An OAuth guide is only useful if you can tell which parts are verified and which
        are a best guess. This page is the contract behind every guide on the site —
        including the places where we checked a real source and had to change what we
        first wrote.
      </p>

      <div className="mt-10 space-y-16">
        <section>
          <SectionHead kicker="The evidence contract" title="Five tags, one job each" />
          <div className="mt-5 grid gap-px overflow-hidden border border-ink/20 bg-ink/15 sm:grid-cols-2 lg:grid-cols-5">
            {TAGS.map((tag) => (
              <div key={tag} className="bg-paper p-4">
                <EvidenceTagPill tag={tag} withDescription />
                <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.1em]">{tagLabels[tag]}</p>
                <p className="mt-1.5 text-[12px] leading-relaxed text-muted">{tagDescriptions[tag]}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 max-w-3xl text-[13px] leading-relaxed text-muted">
            The rule that matters most: <strong className="text-ink">sourced</strong> requires a literal quote
            from a fetched page. The build checks that quote against the live page text
            (<code className="font-mono text-[12px]">pnpm verify:quotes</code>). If the quote is not on the
            page, the guide does not ship. Search-engine snippets never count as sourced.
          </p>
        </section>

        <section>
          <SectionHead kicker="Source trust" title="Trust scores the source. Quotes verify the words." />
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="border border-ink/20 bg-paper p-5">
              <p className="eyebrow flex items-center gap-1.5 text-muted"><Scale className="h-3.5 w-3.5" /> Source trust score (0–100)</p>
              <p className="mt-2 text-sm leading-relaxed text-ink/80">
                A transparent heuristic about <em>who published the page and how the guide uses it</em>:
                declared publisher type checked against the actual domain, documentation surface
                (developer/API docs vs. marketing or login pages), OAuth relevance of the URL/title,
                HTTPS, recency at verification time, and citation/quote linkage. Every guide&apos;s
                Sources section shows the score, tier, and the factors behind it. Community sources
                are capped below provider documentation, and an &ldquo;official&rdquo; label on an
                unrelated domain is capped hard — labels don&apos;t launder mismatched hosts.
              </p>
            </div>
            <div className="border border-ink/20 bg-paper p-5">
              <p className="eyebrow flex items-center gap-1.5 text-muted"><FileSearch className="h-3.5 w-3.5" /> Quote verification (pass/fail)</p>
              <p className="mt-2 text-sm leading-relaxed text-ink/80">
                The separate, stricter check: does the quoted wording actually exist on the fetched
                page? Curated guides must pass <code className="font-mono text-[12px]">pnpm verify:quotes</code> (149 quotes);
                live-generated guides re-check every quote server-side and downgrade failures.
                A high trust score never upgrades a claim — an official page can be stale or
                irrelevant, and a low-trust page can still contain a true sentence. Trust tells
                you how much authority to grant; the quote tells you what was actually said.
              </p>
            </div>
          </div>
          <p className="mt-3 max-w-3xl text-[13px] leading-relaxed text-muted">
            Tiers: <strong className="text-ink">80+</strong> high · <strong className="text-ink">60–79</strong> moderate ·{" "}
            <strong className="text-ink">40–59</strong> low · <strong className="text-ink">below 40</strong> very low.
            Composio&apos;s own toolkit pages score as moderate-to-high for managed-auth status (they are
            first-party for that) while remaining secondary for a provider&apos;s OAuth rules — the factor
            list on each source says so. The score is a reading aid, not a probability of truth.
          </p>
        </section>

        <section>
          <SectionHead kicker="Quality gate" title="No sentence enters a guide before its page passes" />
          <p className="mt-4 max-w-3xl text-[14px] leading-relaxed text-ink/80">
            Live guides run every fetched page through a deterministic gate <em>between fetch and
            assembly</em>. Each page is scored 0–100 on four axes — <strong>source authority</strong> (provider-owned
            docs domain, with Composio toolkit headers earning first-party points for the managed-auth
            decision), <strong>relevance</strong> (OAuth keywords, app-name mentions, setup-topic coverage),
            <strong>completeness</strong> (length, prose sentences, navigation share) and{" "}
            <strong>freshness</strong> (the page&apos;s own last-updated date from meta/JSON-LD/frontmatter when
            published; assumed, never proven, when absent).
          </p>
          <div className="mt-4 grid gap-px overflow-hidden border border-ink/20 bg-ink/15 sm:grid-cols-3">
            {[
              ["Pass — 65+", "Sentences may support `sourced` claims. Two or more passing sources covering the same topic raise the claim to high confidence."],
              ["Warn — 50–64", "Page is kept, but claims from it are downgraded to `reported` with low confidence and an explanatory note."],
              ["Drop — below 50", "The page never reaches assembly, however quotable it looks. Marketing, landing and mostly-navigation pages die here."],
            ].map(([label, body]) => (
              <div key={label} className="bg-paper p-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em]">{label}</p>
                <p className="mt-1.5 text-[12px] leading-relaxed text-muted">{body}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 max-w-3xl text-[13px] leading-relaxed text-muted">
            Thresholds were calibrated on real pages, not intuition: Figma/Zendesk/Linear/GitHub OAuth
            docs score 73–87 (pass), Composio toolkit pages 66 (pass via the managed-auth header signal),
            while homepages, download pages and help-centre introductions score 32–49 (drop) and a
            borderline help article lands at 57 (warn). Two cautions hold: the gate raises trust in the{" "}
            <em>source</em>, not the <em>meaning</em> — keyword relevance can still pick the wrong sentence
            from a good page, which is why sentence scoring and the server-side quote check remain
            separate steps — and any single numeric threshold will misjudge some page, so the timeline
            shows every gate decision with its weakest factors.
          </p>
        </section>

        <section>
          <SectionHead kicker="Two numbers, always separate" title="Your hands-on time ≠ the provider's wait" />
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="border border-ink/20 bg-paper p-5">
              <p className="eyebrow text-muted">Hands-on time</p>
              <p className="mt-2 text-sm leading-relaxed text-ink/80">
                How long it takes <em>you</em> to create the app, register callbacks and get a
                token. Providers almost never publish this, so our estimates are tagged{" "}
                <strong>inferred</strong> and say so in the guide. Anyone quoting you a precise
                “15 minutes” for setup without having done it in your console is guessing too.
              </p>
            </div>
            <div className="border border-ink/20 bg-paper p-5">
              <p className="eyebrow text-muted">Provider approval wait</p>
              <p className="mt-2 text-sm leading-relaxed text-ink/80">
                How long the <em>provider</em> makes you wait after your form is perfect:
                marketplace review, verification, security assessment. This is the number
                that breaks launch dates, so we only state it when a fetched page publishes
                it — and we show the quote.
              </p>
            </div>
          </div>
          <p className="mt-3 max-w-3xl text-[13px] leading-relaxed text-muted">
            Internal use and public distribution get separate answers for the same reason:
            Slack is self-serve for your workspace and a ten-week queue for the Marketplace.
            A guide that averages those into one difficulty score is lying to you.
          </p>
        </section>

        <section>
          <SectionHead kicker="How the library was built" title="Curated, quoted, checked" />
          <ol className="mt-5 space-y-0 border-t border-ink/20">
            {[
              {
                title: "Start from the provider's own docs",
                body: "Registration steps, redirect rules, scope names and review timelines come from official developer documentation, fetched as pages — not from search snippets or memory. Composio's toolkit page supplies the managed-auth status and the practical setup path.",
              },
              {
                title: "Quote it or tag it down",
                body: "Every factual claim in the five curated guides carries a short literal quote. Where a quote could not be found, the claim was rewritten, downgraded to inferred/reported, or removed. The quote verifier re-fetches every source and fails if a quote has drifted.",
              },
              {
                title: "Tag the handoff honestly",
                body: "Each step says whether an agent can do it, you must do it, or either. Console logins, credential creation and provider verification stay human. URL building, token exchange and refresh handling are agent work.",
              },
              {
                title: "Keep the library small and true",
                body: `Five guides, ${sourceCount} sources, hundreds of claims. A library of 100 unverified guides would be worse than five checked ones. The live agent covers the long tail — clearly labelled unreviewed.`,
              },
            ].map((item, index) => (
              <li key={item.title} className="grid gap-2 border-b border-ink/15 py-4 sm:grid-cols-[48px_1fr] sm:gap-4">
                <span className="font-mono text-[12px] text-muted">0{index + 1}</span>
                <div>
                  <h3 className="text-[15px] font-semibold">{item.title}</h3>
                  <p className="mt-1 max-w-3xl text-sm leading-relaxed text-ink/75">{item.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <SectionHead kicker="Corrections we're keeping" title="What checking real sources changed" />
          <div className="mt-5 space-y-4">
            {[
              {
                title: "GitHub Marketplace has no published SLA",
                body: "An early draft quoted a “typical 2–6 week” Marketplace review from a community thread. We could not verify that quote on the page, so the guide now says plainly: GitHub publishes no review-time SLA. The claim is tagged unknown, and the fix is to launch via the authorization URL instead of waiting on a listing.",
              },
              {
                title: "Google's seven-day token expiry is a Testing-mode rule",
                body: "Delivered demos kept “logging out” a week later. Google's docs confirm External apps in Testing get refresh tokens expiring in 7 days (basic profile scopes excepted). The Gmail guide treats Testing as a sandbox with a weekly death clock, not a pilot environment.",
              },
              {
                title: "Slack production redirects have no localhost exception in the docs",
                body: "Slack requires HTTPS redirect URLs; the fetched docs state no localhost carve-out. Local development therefore needs a tunnel or an HTTPS dev domain — a real cost the guide now surfaces up front instead of letting you discover it at 11pm.",
              },
              {
                title: "HubSpot's failure mode is a category mismatch, not a typo",
                body: "HubSpot rejects installs when a scope marked optional in the app is requested as required (or vice versa). The check is mechanical: diff the Auth-tab categories against your install URL. The guide's blocker is written that way, with the quote to prove it.",
              },
            ].map((item) => (
              <div key={item.title} className="flex gap-3 border border-ink/20 bg-paper p-4">
                <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
                <div>
                  <h3 className="text-sm font-semibold">{item.title}</h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 flex items-start gap-2 text-[12px] leading-relaxed text-muted">
            <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            These corrections are why the quote check exists: confident prose drifts. The verifier is the
            difference between “we read the docs in December” and “the docs say this today”.
          </p>
        </section>

        <section>
          <SectionHead kicker="The live agent" title="How a guide is generated for an unfamiliar app" />
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {[
              {
                icon: FileSearch,
                title: "Search, then fetch",
                body: "Bing HTML search finds candidate documentation pages (no API key). Pages are fetched directly, with a readability extraction and a reader-service fallback. Search snippets are used only to locate pages — never as evidence.",
              },
              {
                icon: Scale,
                title: "Extract literal sentences",
                body: "Setup, redirect, token, review and scope sentences are pulled verbatim from fetched text. Each sourced claim displays its quote; the server re-checks every quote against the fetched page and downgrades any that fail.",
              },
              {
                icon: TriangleAlert,
                title: "Label the gaps",
                body: "Anything the pages don't say — lifetimes, PKCE support, review existence — becomes an explicit unknown in the guide, not a plausible-sounding invention. Live guides are marked unreviewed until a human checks them.",
              },
            ].map((item) => (
              <div key={item.title} className="border-t-2 border-ink pt-3">
                <item.icon className="h-4 w-4 text-muted" />
                <h3 className="mt-2 text-sm font-semibold">{item.title}</h3>
                <p className="mt-1.5 text-[12px] leading-relaxed text-muted">{item.body}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 max-w-3xl text-[13px] leading-relaxed text-muted">
            Try it on an app outside the library —{" "}
            <Link href="/research?app=Figma" className="link-arrow">Figma</Link> is a good test: the agent
            should find Composio&apos;s managed-auth status and Figma&apos;s own OAuth docs, and should
            refuse to invent a review timeline Figma never published.
          </p>
        </section>

        <section>
          <SectionHead kicker="Limitations" title="What this site does not do" />
          <ul className="mt-5 space-y-2.5 text-sm leading-relaxed text-ink/80">
            {[
              "It does not create OAuth apps or hold credentials. No provider account was registered and no client secret exists anywhere in this project.",
              "It does not guarantee a review outcome or duration. Published timelines are the provider's own words, quoted — actual queues vary.",
              "\"Tested\" in the curated guides means we fetched the page and ran the quote check. It does not mean we completed the provider's registration flow end-to-end.",
              "Docs change. Quotes are re-verified by the script, but a provider can quietly edit a page; treat six-month-old guides as stale and re-run research.",
              "The live agent is extractive by design. For apps whose docs bury OAuth setup in PDFs, support portals or login-walled consoles, it will produce a guide full of unknowns — which is the honest answer.",
            ].map((item) => (
              <li key={item} className="flex gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-ink/40" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/research" className="inline-flex items-center gap-2 rounded-full border border-ink bg-ink px-4 py-2 text-sm font-medium text-paper transition-colors hover:bg-lime hover:text-ink">
              Run the live agent <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/#library" className="link-arrow inline-flex items-center self-center text-sm">
              Browse the five curated guides
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
