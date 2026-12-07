# OAuth Onramp

**Live:** https://oauth-onramp.vercel.app · **Repo:** https://github.com/shrijit37/oauth-onramp

**Know what it takes to get your users connected.** A decision-first field guide to
creating a provider OAuth app: whether you need one at all, how long the setup takes
*you*, how long the provider makes you wait, what breaks, and what an agent can do
versus what only you can do.

Built as a Composio APM take-home. Five curated, quote-verified guides ship in the
library (GitHub, Slack, Gmail/Google, HubSpot, Linear). Anything else can be
researched live: the agent reads the provider's own documentation and produces an
evidence-tagged draft guide in about a minute.

## Run it

Requires Node 20+ and pnpm (or npm).

```bash
pnpm install
pnpm dev            # http://localhost:3000
```

No environment variables, API keys, database, or provider credentials are needed.
The live agent is deliberately keyless (see *Key decisions*).

Useful commands:

```bash
pnpm build          # production build
pnpm lint           # eslint
pnpm verify:quotes  # re-fetch every cited source and check all 149 sourced quotes
```

`verify:quotes` exits non-zero if any `sourced` quote is not a literal substring of
the fetched page text. Run it before trusting a guide after a docs change.

## What a guide contains

Every guide (curated or generated) uses the same six blocks:

1. **The decision** — difficulty tier (1–4), your hands-on minutes, provider approval
   wait in days, and Composio managed-auth availability, side by side. Internal use
   and public distribution get separate answers.
2. **Do you even need your own OAuth app?** — managed auth vs bring-your-own-app
   trade-off, grounded in the app's Composio toolkit page.
3. **Requirements** — account/app type, redirect-URI rules (HTTPS/localhost/exact
   match), PKCE, token lifetimes, and the tracked scopes with review triggers.
4. **The path** — ordered steps, each tagged `you`, `agent`, or `either`, with a
   "why the agent stops here" note where a human is required.
5. **Where it breaks / testing notes** — the failure modes we verified: seven-day
   Testing tokens (Google), HTTPS-only redirects with no localhost exception (Slack),
   scope-category mismatches (HubSpot), hidden distribution defaults (Linear)…
6. **Evidence ledger** — every claim tagged
   `tested | sourced | reported | inferred | unknown`, with the literal quote for
   sourced claims, plus full source list and Markdown/JSON share export.

## Key decisions

**Decision first, docs second.** Developers don't ask "what are the Slack scopes?" —
they ask "can I ship this week?" So the first screen of every guide is the decision
card: tier, hands-on time, approval wait, managed-auth yes/no. The six blocks sit
behind it, not instead of it.

**Managed auth is the product spine.** For most integrations the right first answer is
"you may not need your own OAuth app." Every guide states the Composio managed-auth
status (checked on the live toolkit page, e.g. `docs.composio.dev/toolkits/figma.md`)
and when to bring your own app anyway (own consent identity, dedicated quota,
unapproved scope, unverified-app warning).

**Hands-on time ≠ approval wait.** A 20-minute form can sit behind a 10-week
marketplace queue. The two numbers are always shown separately, and approval waits
are only stated when a fetched page publishes them — with the quote.

**Static-first, agent additive.** The five library guides are curated TypeScript
(`data/guides/`) validated by a Zod schema, because a library of unchecked guides is
worse than a small true one. The live agent generates clearly-labelled *unreviewed*
drafts for everything else. Live guides are shareable via a compressed URL fragment
(lz-string) with copy-as-Markdown fallback — no database, no accounts.

**Keyless extractive agent.** With no LLM/search API keys available, the live agent
is a pipeline, not a prompt: Bing + Brave HTML search → developer-portal probe
(`developers.<domain>` crawl for OAuth pages) → direct fetch with Cheerio article
extraction and a reader-service fallback → literal sentence extraction by category
(create/redirect/token/review/scope/PKCE) → guide assembly → server-side quote
re-verification (any quote not on its fetched page is downgraded). What the docs
don't say becomes an explicit `unknown`, never confident prose.

**Evidence is a build gate.** `pnpm verify:quotes` re-fetches all 30+ cited pages
and checks 149 sourced quotes. It caught real drift during development — see below.

**A quality gate sits between fetch and assembly (live agent).** Every fetched
page is scored before its sentences may enter a guide: source authority
(provider-owned docs domain; Composio toolkit headers count for the managed-auth
decision), OAuth relevance (keyword/app-name/topic coverage), length & completeness
(navigation share penalised), and freshness (the page's own last-updated date when
published). Pass ≥65 supports `sourced` claims (high confidence when 2+ passing
sources cover the topic, medium for one); warn 50–64 keeps the page but downgrades
its claims to `reported`/low; below 50 the page is dropped. Thresholds were
calibrated on real pages (provider OAuth docs 73–87 pass; homepages/downloads/help
intros 32–49 drop). The gate raises trust in the *source*, not the *meaning* —
sentence selection and the quote check remain separate steps.

**Source trust is scored, quote verification is separate.** Every source gets a
transparent 0–100 trust assessment (shown per-source in each guide, the Markdown
export, and the verifier's report) from observable signals: declared publisher type
checked against the actual domain, documentation surface vs marketing/login pages,
OAuth relevance, HTTPS, recency at verification, and citation/quote linkage.
Community sources are capped below provider docs, and an "official" label on a
mismatched domain is capped hard. Trust never upgrades a claim's evidence tag —
quote verification (does the wording exist on the fetched page?) remains the
pass/fail gate.

## What we tested

- **Quote verification (automated):** all 149 sourced quotes across the five guides
  re-fetched and substring-checked. Initially 36 failed; fixes included element-boundary
  spacing for table extraction, markdown-insensitive normalisation, replacing
  paraphrased/composite quotes with verbatim sentences, and one downgrade (below).
- **Live agent runs:** `Figma` (managed auth found; real OAuth-app and authentication
  docs extracted; 6 sources), `Zendesk` (developer docs found via portal probe),
  `Airtable` (honest mostly-unknown guide — its OAuth docs are hard to reach),
  `https://linear.app` (domain input handled; SPA docs produce partial unknowns).
- **Browser QA:** home, library filters, all five guide pages, method page, and the
  full `/research?app=Figma` flow (streaming timeline → generated guide → share hash).

### Corrections the sources forced

- **GitHub Marketplace has no published SLA.** An early draft quoted a "typical
  2–6 week" review from a community thread; we could not verify that quote, so the
  guide now states no SLA is published and tags the timeline `unknown`.
- **Google's seven-day brand-verification window disappeared.** The wording
  ("Compliant verification results are valid for 7 days… Need to re-verify") was on
  Google's help page during research but is no longer present. That blocker is now
  tagged `unknown` with the reasoning shown, instead of asserting a stale number.
  (The seven-day *Testing-mode refresh-token* expiry is a different claim and still
  verifies against Google Identity docs.)
- **Slack production redirects:** docs require HTTPS with no localhost exception —
  local dev needs a tunnel. Surfaced up front instead of discovered late.

## Limitations

- No provider account was created and no OAuth app registered; "tested" means we
  fetched the page and ran the quote check, not that we completed a registration
  flow. No credentials exist in this repo.
- Providers rarely publish setup-time estimates; hands-on minutes are tagged
  `inferred` everywhere.
- Docs change: run `pnpm verify:quotes` to detect drift. A failing quote means the
  guide text needs a fix, not that the check is noisy.
- The live agent is extractive: if a provider buries OAuth setup in PDFs, support
  portals, or login-walled consoles, the generated guide will be full of explicit
  unknowns. That is the honest output for those apps.
- Search is keyless (Brave/Bing HTML). Brave rate-limits (HTTP 429) will degrade
  results to Bing-only for a period; the portal probe compensates for many apps.

## Path to 100 guides

The five curated guides are templates for the rest. Scaling is mostly mechanical:
each new guide is one TypeScript file against the existing schema + helpers, with
quotes added as we fetch each provider's docs. The quote verifier scales linearly
and gives a coverage dashboard for free (per-guide claim counts by evidence tag).
The live agent covers the long tail meanwhile, and its generated guides can be
promoted to curated status by a human reviewing them against the ledger — the
`reviewed` flag and generator metadata in the schema already support that workflow.

## Stack

Next.js 16 (App Router), TypeScript, Tailwind 4, Zod schema validation, Cheerio for
extraction (jsdom/Readability were removed — jsdom 31's ESM-only dependency chain
crashes under Vercel's serverless require), lz-string for shareable guide URLs.
No database, no auth, no API keys.
