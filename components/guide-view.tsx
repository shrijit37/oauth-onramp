"use client";

import Link from "next/link";
import { ArrowUpRight, Clock3, ShieldCheck, Sparkles } from "lucide-react";
import type { Guide } from "@/lib/schema";
import { tagDescriptions, tagLabels, tierDescriptions } from "@/lib/schema";
import {
  collectClaims,
  countLabel,
  daysLabel,
  evidenceCounts,
  sourceFor,
} from "@/lib/utils";
import { guideToMarkdown } from "@/lib/markdown";
import { assessSourceTrust, getSourceCitationStats } from "@/lib/source-trust";
import { CopyActions } from "@/components/copy-actions";
import {
  AppMark,
  EvidenceTagPill,
  ManagedBadge,
  SectionHead,
  SourceTrustPill,
  TierPill,
} from "@/components/ui";

const confidenceStyles: Record<string, string> = {
  high: "border-[#8fb47c] bg-[#dcefcf] text-[#1c4d2d]",
  medium: "border-[#d1b15f] bg-[#f4e7bb] text-[#664a07]",
  low: "border-[#c9837b] bg-[#f2cfcb] text-[#7c1f19]",
};

function ConfidencePill({ confidence }: { confidence: NonNullable<Guide["summary"]["evidence"]["confidence"]> }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.11em] ${confidenceStyles[confidence] ?? ""}`}
      title={
        confidence === "high"
          ? "Quality gate: 2+ passing sources independently cover this topic."
          : confidence === "medium"
            ? "Quality gate: one passing source supports this claim."
            : "Quality gate: only a sub-threshold source supports this claim, so it is graded reported, not sourced."
      }
    >
      Confidence · {confidence}
    </span>
  );
}

function EvidenceLine({ guide, evidence }: { guide: Guide; evidence: Guide["summary"]["evidence"] }) {
  const source = sourceFor(guide, evidence);
  const trust = source ? assessSourceTrust(source, guide) : undefined;
  return (
    <div className="mt-2 space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <EvidenceTagPill tag={evidence.tag} />
        {evidence.confidence ? <ConfidencePill confidence={evidence.confidence} /> : null}
        {source ? (
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-[10px] text-muted underline decoration-ink/20 underline-offset-2 hover:text-ink"
          >
            {source.title.split(":")[0]}
          </a>
        ) : null}
        {trust ? <SourceTrustPill trust={trust} className="px-2 py-0.5 text-[9px]" /> : null}
      </div>
      {evidence.quote ? (
        <blockquote className="border-l-2 border-ink/20 pl-2.5 text-[12px] leading-relaxed text-muted">
          “{evidence.quote}”
        </blockquote>
      ) : null}
      {evidence.note ? (
        <p className="text-[12px] leading-relaxed text-muted">{evidence.note}</p>
      ) : null}
    </div>
  );
}

function DecisionCard({ guide }: { guide: Guide }) {
  const wait = daysLabel(
    guide.decision.providerWait.daysMin,
    guide.decision.providerWait.daysMax,
  );
  const managed =
    guide.decision.managedAuth.status === "available"
      ? "Yes"
      : guide.decision.managedAuth.status === "unavailable"
        ? "No"
        : "Unknown";

  return (
    <section className="hard-card relative mt-8 overflow-hidden bg-paper">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/15 bg-paper-2/60 px-5 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="eyebrow text-muted">The decision</span>
          <TierPill tier={guide.decision.tier} />
        </div>
        <ManagedBadge status={guide.decision.managedAuth.status} />
      </div>

      <div className="grid divide-y divide-ink/15 md:grid-cols-3 md:divide-x md:divide-y-0">
        <div className="p-5 sm:p-6">
          <p className="eyebrow flex items-center gap-1.5 text-muted">
            <Clock3 className="h-3 w-3" /> Your hands-on time
          </p>
          <p className="display mt-2 text-4xl leading-none tabular">
            {countLabel(guide.decision.yourTime.minutesMin, guide.decision.yourTime.minutesMax)}
          </p>
          <p className="mt-2 text-[12px] leading-relaxed text-muted">
            {guide.decision.yourTime.label}
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="eyebrow flex items-center gap-1.5 text-muted">
            <ShieldCheck className="h-3 w-3" /> Provider approval wait
          </p>
          <p className="display mt-2 text-4xl leading-none tabular">{wait}</p>
          <p className="mt-2 text-[12px] leading-relaxed text-muted">
            {guide.decision.providerWait.label}
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="eyebrow flex items-center gap-1.5 text-muted">
            <Sparkles className="h-3 w-3" /> Managed auth
          </p>
          <p className="display mt-2 text-4xl leading-none">{managed}</p>
          <p className="mt-2 text-[12px] leading-relaxed text-muted">
            {guide.decision.managedAuth.status === "available"
              ? "Composio can supply the OAuth app, so you may skip the provider console."
              : "You need your own OAuth credentials for this app."}
          </p>
        </div>
      </div>

      <div className="border-t border-ink/15 px-5 py-4 sm:px-6">
        <p className="max-w-4xl text-[14px] leading-relaxed">
          <span className="font-semibold">T{guide.decision.tier}: {tierDescriptions[guide.decision.tier]}</span>{" "}
          {guide.decision.tierReason.text}
        </p>
        <EvidenceLine guide={guide} evidence={guide.decision.tierReason.evidence} />
      </div>

      <div className="grid border-t border-ink/15 md:grid-cols-2 md:divide-x md:divide-ink/15">
        <div className="p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <p className="eyebrow text-muted">Internal use</p>
            <EvidenceTagPill tag={guide.decision.internalUse.evidence.tag} />
          </div>
          <p className="mt-2 text-sm leading-relaxed">{guide.decision.internalUse.text}</p>
        </div>
        <div className="p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <p className="eyebrow text-muted">Public distribution</p>
            <EvidenceTagPill tag={guide.decision.publicUse.evidence.tag} />
          </div>
          <p className="mt-2 text-sm leading-relaxed">{guide.decision.publicUse.text}</p>
        </div>
      </div>
    </section>
  );
}

function RequirementCard({
  label,
  value,
  claim,
}: {
  label: string;
  value: React.ReactNode;
  claim: Guide["summary"];
}) {
  return (
    <div className="border-t border-ink/20 py-3">
      <div className="flex items-start justify-between gap-3">
        <p className="eyebrow text-muted">{label}</p>
        <EvidenceTagPill tag={claim.evidence.tag} />
      </div>
      <div className="mt-1.5 text-sm leading-relaxed">{value}</div>
    </div>
  );
}

function ActorBadge({ actor }: { actor: Guide["steps"][number]["actor"] }) {
  if (actor === "agent") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-ink bg-lime px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-lime-ink">
        Agent
      </span>
    );
  }
  if (actor === "either") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-ink/30 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
        Either
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-ink bg-ink px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-paper">
      You
    </span>
  );
}

export function GuideView({
  guide,
  live = false,
  shareUrl,
}: {
  guide: Guide;
  live?: boolean;
  shareUrl?: string;
}) {
  const markdown = guideToMarkdown(guide);
  const claims = collectClaims(guide);
  const counts = evidenceCounts(guide);
  const openQuestions = guide.evidenceSummary.unknown.length;
  const sourced = counts.sourced;
  const sourceCount = guide.sources.length;
  const citationStats = getSourceCitationStats(guide);
  const trustBySourceId = new Map(
    guide.sources.map((source) => [source.id, assessSourceTrust(source, guide, citationStats.get(source.id))]),
  );
  const avgTrust = sourceCount
    ? Math.round([...trustBySourceId.values()].reduce((sum, trust) => sum + trust.score, 0) / sourceCount)
    : 0;

  return (
    <article className="mx-auto w-full max-w-6xl px-5 sm:px-8">
      {live ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-sm border border-[#b7892a] bg-[#f8ebc4] px-4 py-3">
          <p className="text-[13px] leading-relaxed">
            <span className="font-semibold">Auto-researched, not reviewed.</span>{" "}
            This guide was generated live from {sourceCount} fetched sources. Every
            sourced claim carries a quote; confirm anything important in the provider
            console before you build on it.
          </p>
          <span className="eyebrow text-[#664a07]">Unreviewed · {openQuestions} open questions</span>
        </div>
      ) : null}

      <header className={live ? "pt-8" : "pt-10 sm:pt-14"}>
        <nav className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
          <Link href="/" className="hover:text-ink">Library</Link>
          <span>/</span>
          <span className="text-ink">{guide.app.name}</span>
        </nav>

        <div className="mt-5 flex flex-wrap items-start justify-between gap-5">
          <div className="flex items-start gap-4">
            <AppMark app={guide.app} size="lg" />
            <div>
              <h1 className="display text-5xl leading-[0.95] sm:text-6xl">
                {guide.app.name}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
                <span>{guide.app.category}</span>
                <span className="h-1 w-1 rounded-full bg-muted/60" />
                <span>{sourceCount} sources</span>
                <span className="h-1 w-1 rounded-full bg-muted/60" />
                <span>Verified {guide.meta.lastVerified}</span>
                {!guide.meta.reviewed ? (
                  <>
                    <span className="h-1 w-1 rounded-full bg-muted/60" />
                    <span className="text-[#7a3515]">Unreviewed</span>
                  </>
                ) : null}
              </div>
            </div>
          </div>
          <div className="no-print">
            <CopyActions markdown={markdown} shareUrl={shareUrl} />
          </div>
        </div>

        <p className="mt-6 max-w-3xl text-[17px] leading-relaxed text-ink/75">
          {guide.app.description}
        </p>
      </header>

      <DecisionCard guide={guide} />

      <div className="mt-14 grid gap-12 lg:grid-cols-[minmax(0,1fr)_240px]">
        <div className="min-w-0 space-y-16">
          <section>
            <SectionHead kicker="The short version" title="What you are signing up for" />
            <div className="mt-5 border-l-4 border-lime pl-5">
              <p className="display text-2xl leading-snug sm:text-[28px]">{guide.summary.text}</p>
            </div>
            <EvidenceLine guide={guide} evidence={guide.summary.evidence} />
          </section>

          <section>
            <SectionHead
              kicker="First decision"
              title="Do you even need your own OAuth app?"
              id="own-app"
            />
            <div className="mt-5 grid gap-px overflow-hidden border border-ink/20 bg-ink/15 md:grid-cols-2">
              <div className="bg-paper p-5">
                <p className="eyebrow text-muted">Use managed auth when</p>
                <p className="mt-2 text-sm leading-relaxed">{guide.decision.needOwnApp.text}</p>
                <div className="mt-4">
                  <ManagedBadge status={guide.decision.managedAuth.status} />
                </div>
                {guide.decision.managedAuth.toolkitUrl ? (
                  <a
                    href={guide.decision.managedAuth.toolkitUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link-arrow mt-4 inline-flex text-sm font-medium"
                  >
                    Composio&apos;s {guide.app.name} toolkit <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                ) : null}
              </div>
              <div className="bg-paper-2/70 p-5">
                <p className="eyebrow text-muted">What managed does and does not cover</p>
                <p className="mt-2 text-sm leading-relaxed">{guide.decision.managedAuth.note}</p>
                <EvidenceLine guide={guide} evidence={guide.decision.managedAuth.evidence} />
              </div>
            </div>
            <p className="mt-3 text-[12px] leading-relaxed text-muted">
              This is a product recommendation, not a provider requirement.{" "}
              {guide.decision.needOwnApp.evidence.tag === "inferred"
                ? "It is tagged inferred in the ledger."
                : null}
            </p>
          </section>

          <section>
            <SectionHead kicker="Configuration" title="What the provider requires" id="requirements" />
            <div className="mt-4 grid gap-x-8 sm:grid-cols-2">
              <RequirementCard label="Account" value={guide.requirements.account.text} claim={guide.requirements.account} />
              <RequirementCard label="App type" value={guide.requirements.appType.text} claim={guide.requirements.appType} />
              <RequirementCard
                label="Redirect URIs"
                value={
                  <div>
                    <div className="mb-2 flex flex-wrap gap-1.5">
                      {[
                        ["HTTPS", guide.requirements.redirectUris.httpsOnly],
                        ["Localhost", guide.requirements.redirectUris.localhost],
                        ["Exact match", guide.requirements.redirectUris.exactMatch],
                      ].map(([label, value]) => (
                        <span
                          key={String(label)}
                          className="rounded-sm border border-ink/20 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-muted"
                        >
                          {label}: {value === null ? "?" : value ? "yes" : "no"}
                        </span>
                      ))}
                    </div>
                    {guide.requirements.redirectUris.notes.text}
                  </div>
                }
                claim={guide.requirements.redirectUris.notes}
              />
              <RequirementCard label="PKCE" value={guide.requirements.pkce.text} claim={guide.requirements.pkce} />
              <div className="sm:col-span-2">
                <RequirementCard label="Token lifetime" value={guide.requirements.tokenLifetime.text} claim={guide.requirements.tokenLifetime} />
              </div>
            </div>
          </section>

          <section>
            <SectionHead
              kicker="Permissions"
              title="Scopes, and which ones trigger review"
              id="scopes"
              aside={
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
                  {guide.requirements.scopes.length} scopes tracked
                </span>
              }
            />
            <div className="mt-4 overflow-hidden border border-ink/20">
              {guide.requirements.scopes.map((scope, index) => (
                <div
                  key={scope.scope}
                  className={`grid gap-2 px-4 py-4 sm:grid-cols-[180px_1fr_auto] sm:items-start ${
                    index ? "border-t border-ink/12" : ""
                  }`}
                >
                  <div>
                    <code className="break-all font-mono text-[12px] font-medium">{scope.scope}</code>
                    {scope.reviewTrigger ? (
                      <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.1em] text-[#7a3515]">
                        Review trigger
                      </p>
                    ) : null}
                  </div>
                  <p className="text-sm leading-relaxed text-ink/80">{scope.why}</p>
                  <EvidenceTagPill tag={scope.evidence.tag} />
                </div>
              ))}
            </div>
            <p className="mt-2 text-[12px] text-muted">
              Tags show the weakest evidence behind each row. Open the ledger for the quote.
            </p>
          </section>

          <section>
            <SectionHead
              kicker="The path"
              title="What to do, and who does it"
              id="path"
              aside={
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
                  {guide.steps.filter((step) => step.actor === "agent").length} agent-doable ·{" "}
                  {guide.steps.filter((step) => step.actor === "you").length} hands-on
                </span>
              }
            />
            <ol className="mt-5 border-t border-ink/20">
              {guide.steps.map((step, index) => (
                <li key={step.title} className="grid gap-3 border-b border-ink/15 py-5 sm:grid-cols-[40px_1fr]">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full border border-ink/25 font-mono text-[11px] tabular">
                    {String(index + 1).padStart(2, "0")}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[15px] font-semibold">{step.title}</h3>
                      <ActorBadge actor={step.actor} />
                    </div>
                    <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink/80">{step.detail}</p>
                    {step.whyNotAgent ? (
                      <p className="mt-2 max-w-2xl text-[12px] leading-relaxed text-muted">
                        <span className="font-medium text-ink/70">Why the agent stops here:</span>{" "}
                        {step.whyNotAgent}
                      </p>
                    ) : null}
                    {step.url ? (
                      <a
                        href={step.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="link-arrow mt-2 inline-flex text-[12px]"
                      >
                        Open the console <ArrowUpRight className="h-3 w-3" />
                      </a>
                    ) : null}
                    <EvidenceLine guide={guide} evidence={step.evidence} />
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section>
            <SectionHead kicker="Failure modes" title="Where it breaks" id="blockers" />
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {guide.blockers.map((blocker, index) => (
                <div key={blocker.title} className="flex flex-col border border-ink/20 bg-paper p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-mono text-[10px] text-muted">B{String(index + 1).padStart(2, "0")}</p>
                    <EvidenceTagPill tag={blocker.evidence.tag} />
                  </div>
                  <h3 className="mt-2 text-[15px] font-semibold leading-snug">{blocker.title}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-ink/75">{blocker.detail}</p>
                  <div className="mt-auto pt-3">
                    <p className="rounded-sm bg-lime/35 px-2.5 py-2 text-[12px] leading-relaxed">
                      <span className="font-semibold">Fix: </span>
                      {blocker.fix}
                    </p>
                    {blocker.escalateWhen ? (
                      <p className="mt-2 text-[11px] leading-relaxed text-muted">
                        <span className="font-medium text-ink/70">Escalate when: </span>
                        {blocker.escalateWhen}
                      </p>
                    ) : null}
                  </div>
                  <EvidenceLine guide={guide} evidence={blocker.evidence} />
                </div>
              ))}
            </div>
          </section>

          <section>
            <SectionHead kicker="Before launch" title="Testing notes" id="testing" />
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              {guide.testMode.map((item, index) => (
                <div key={item.title} className="border-t-2 border-ink pt-3">
                  <p className="font-mono text-[10px] text-muted">T{index + 1}</p>
                  <h3 className="mt-1 text-sm font-semibold leading-snug">{item.title}</h3>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-ink/75">{item.detail}</p>
                  <p className="mt-2 text-[12px] leading-relaxed">
                    <span className="font-semibold">Do this: </span>
                    {item.fix}
                  </p>
                  <div className="mt-2">
                    <EvidenceTagPill tag={item.evidence.tag} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <SectionHead
              kicker="Show your work"
              title="The evidence ledger"
              id="evidence"
              aside={
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
                  {claims.length} claims
                </span>
              }
            />
            <div className="mt-4 grid grid-cols-2 gap-px overflow-hidden border border-ink/20 bg-ink/15 sm:grid-cols-5">
              {(["tested", "sourced", "reported", "inferred", "unknown"] as const).map((tag) => (
                <div key={tag} className="bg-paper px-3 py-3">
                  <p className="display text-2xl tabular">{counts[tag]}</p>
                  <p className="eyebrow mt-1 text-[9px] text-muted">{tagLabels[tag]}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 max-w-3xl text-[12px] leading-relaxed text-muted">
              {tagDescriptions.sourced} Tested means we performed the action; sourced
              means a fetched page contains the quote; reported is a second-hand claim;
              inferred is our reasoning; unknown is an open question.
            </p>

            <details className="group mt-4 border border-ink/20 bg-paper">
              <summary className="flex items-center justify-between gap-3 px-4 py-3 text-sm font-medium">
                <span>Open every claim and its source ({claims.length})</span>
                <span className="font-mono text-[10px] text-muted group-open:hidden">expand ↓</span>
                <span className="hidden font-mono text-[10px] text-muted group-open:inline">collapse ↑</span>
              </summary>
              <div className="max-h-[640px] overflow-y-auto border-t border-ink/15">
                {claims.map((row, index) => {
                  const source = sourceFor(guide, row.claim.evidence);
                  return (
                    <div key={`${row.label}-${index}`} className="border-b border-ink/10 px-4 py-3 last:border-b-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-mono text-[9px] uppercase tracking-[0.09em] text-muted">{row.label}</p>
                        <span className="flex items-center gap-1.5">
                          {row.claim.evidence.confidence ? (
                            <ConfidencePill confidence={row.claim.evidence.confidence} />
                          ) : null}
                          <EvidenceTagPill tag={row.claim.evidence.tag} />
                        </span>
                      </div>
                      <p className="mt-1 text-[13px] leading-relaxed">{row.claim.text}</p>
                      {row.claim.evidence.quote ? (
                        <p className="mt-2 border-l-2 border-ink/20 pl-2.5 text-[12px] italic leading-relaxed text-muted">
                          “{row.claim.evidence.quote}”
                        </p>
                      ) : null}
                      {row.claim.evidence.note ? (
                        <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{row.claim.evidence.note}</p>
                      ) : null}
                      {source ? (
                        <a
                          href={source.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.08em] text-muted underline decoration-ink/20 underline-offset-2 hover:text-ink"
                        >
                          {source.title} <ArrowUpRight className="h-2.5 w-2.5" />
                        </a>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </details>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="border border-ink/20 p-4">
                <p className="eyebrow text-muted">What we tested</p>
                <ul className="mt-2 space-y-1.5 text-[12px] leading-relaxed text-ink/75">
                  {guide.evidenceSummary.tested.map((item) => <li key={item}>— {item}</li>)}
                </ul>
              </div>
              <div className="border border-ink/20 p-4">
                <p className="eyebrow text-muted">Still unknown</p>
                <ul className="mt-2 space-y-1.5 text-[12px] leading-relaxed text-ink/75">
                  {guide.evidenceSummary.unknown.map((item) => <li key={item}>— {item}</li>)}
                </ul>
              </div>
            </div>
          </section>

          <section>
            <SectionHead
              kicker="Primary material"
              title="Sources & trust"
              id="sources"
              aside={
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
                  Avg. trust {avgTrust}/100
                </span>
              }
            />
            <p className="mt-3 max-w-3xl text-[12px] leading-relaxed text-muted">
              Trust scores how much authority a source deserves — publisher/domain match,
              documentation surface, OAuth relevance, recency at verification, and how
              quote-linked its citations are. It is separate from quote verification:
              a high-trust page can still be stale, and the quote under each claim is
              the check that the wording is really there.
            </p>
            <div className="mt-4 divide-y divide-ink/12 border-y border-ink/20">
              {guide.sources.map((source) => {
                const trust = trustBySourceId.get(source.id);
                return (
                  <div key={source.id} className="group flex items-start justify-between gap-4 py-3.5 transition-colors hover:bg-paper-2/50">
                    <div className="min-w-0">
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-medium decoration-ink/30 underline-offset-3 hover:underline"
                      >
                        {source.title}
                      </a>
                      <p className="mt-0.5 font-mono text-[10px] text-muted">
                        {source.kind} · fetched {source.fetchedAt}
                        {trust
                          ? ` · cited by ${trust.citedClaims} claim${trust.citedClaims === 1 ? "" : "s"} · ${trust.quoteLinkedClaims} quote-linked`
                          : ""}
                      </p>
                      {trust ? (
                        <>
                          <p className="mt-1.5 max-w-2xl text-[12px] leading-relaxed text-ink/70">{trust.summary}</p>
                          <p className="mt-1 flex max-w-2xl flex-wrap gap-x-2 gap-y-0.5 text-[10px] leading-relaxed text-muted">
                            {trust.factors
                              .filter((factor) => factor.points !== 0)
                              .slice(0, 5)
                              .map((factor) => (
                                <span key={factor.label}>
                                  {factor.label}{" "}
                                  <span className={factor.points > 0 ? "text-[#2c7a4b]" : "text-[#a92c22]"}>
                                    {factor.points > 0 ? "+" : ""}
                                    {factor.points}
                                  </span>
                                </span>
                              ))}
                          </p>
                        </>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {trust ? <SourceTrustPill trust={trust} /> : null}
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open source: ${source.title}`}
                        className="text-muted transition-colors hover:text-ink"
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="no-print border-t border-ink/20 pt-5">
            <CopyActions markdown={markdown} shareUrl={shareUrl} />
          </div>
        </div>

        <aside className="no-print hidden lg:block">
          <div className="sticky top-24 space-y-5">
            <div className="border-t border-ink/20 pt-3">
              <p className="eyebrow text-muted">On this page</p>
              <nav className="mt-2 space-y-1.5 text-[12px] text-muted">
                {[
                  ["Do you need an app?", "#own-app"],
                  ["Requirements", "#requirements"],
                  ["Scopes", "#scopes"],
                  ["The path", "#path"],
                  ["Where it breaks", "#blockers"],
                  ["Testing", "#testing"],
                  ["Evidence", "#evidence"],
                  ["Sources", "#sources"],
                ].map(([label, href]) => (
                  <a key={href} href={href} className="block hover:text-ink">
                    {label}
                  </a>
                ))}
              </nav>
            </div>
            <div className="border-t border-ink/20 pt-3">
              <p className="eyebrow text-muted">The numbers</p>
              <dl className="mt-2 space-y-2 text-[12px]">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Sourced claims</dt>
                  <dd className="font-mono tabular">{sourced}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Open questions</dt>
                  <dd className="font-mono tabular">{openQuestions}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Sources</dt>
                  <dd className="font-mono tabular">{sourceCount}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Avg. source trust</dt>
                  <dd className="font-mono tabular">{avgTrust}/100</dd>
                </div>
              </dl>
            </div>
            <p className="text-[11px] leading-relaxed text-muted">
              No provider account was created for this guide unless the ledger says
              otherwise. Quotes are checked against fetched page text.
            </p>
          </div>
        </aside>
      </div>
    </article>
  );
}
