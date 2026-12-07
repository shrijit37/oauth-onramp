import type { Guide } from "@/lib/schema";
import { tagLabels, tierLabels } from "@/lib/schema";
import { assessSourceTrust, getSourceCitationStats } from "@/lib/source-trust";
import { countLabel, daysLabel } from "@/lib/utils";

function decisionLine(guide: Guide) {
  return `**${tierLabels[guide.decision.tier]}** (T${guide.decision.tier}) — ${guide.decision.tierReason.text}`;
}

export function guideToMarkdown(guide: Guide): string {
  const lines: string[] = [];
  lines.push(`# ${guide.app.name}: OAuth app setup guide`);
  lines.push("");
  lines.push(
    `> ${guide.summary.text}`,
  );
  lines.push("");
  lines.push(`- **Difficulty:** ${decisionLine(guide)}`);
  lines.push(`- **Hands-on time:** ${countLabel(guide.decision.yourTime.minutesMin, guide.decision.yourTime.minutesMax)}`);
  lines.push(`- **Provider wait:** ${guide.decision.providerWait.label} (${daysLabel(guide.decision.providerWait.daysMin, guide.decision.providerWait.daysMax)})`);
  lines.push(`- **Internal use:** ${guide.decision.internalUse.text}`);
  lines.push(`- **Public distribution:** ${guide.decision.publicUse.text}`);
  lines.push(`- **Managed auth:** ${guide.decision.managedAuth.status}${guide.decision.managedAuth.toolkitUrl ? ` — ${guide.decision.managedAuth.toolkitUrl}` : ""}`);
  lines.push(`- **Last verified:** ${guide.meta.lastVerified}`);
  lines.push("");
  lines.push("## Do you need your own OAuth app?");
  lines.push("");
  lines.push(guide.decision.needOwnApp.text);
  lines.push("");
  lines.push(guide.decision.managedAuth.note);
  lines.push("");

  lines.push("## Requirements");
  lines.push("");
  lines.push(`- **Account:** ${guide.requirements.account.text}`);
  lines.push(`- **App type:** ${guide.requirements.appType.text}`);
  lines.push(`- **Redirect URIs:** ${guide.requirements.redirectUris.notes.text}`);
  lines.push(`- **PKCE:** ${guide.requirements.pkce.text}`);
  lines.push(`- **Tokens:** ${guide.requirements.tokenLifetime.text}`);
  lines.push("");
  lines.push("| Scope | Why it matters | Review trigger |");
  lines.push("| --- | --- | --- |");
  for (const scope of guide.requirements.scopes) {
    lines.push(`| \`${scope.scope}\` | ${scope.why} | ${scope.reviewTrigger ? "Yes" : "No"} |`);
  }
  lines.push("");

  lines.push("## The path");
  lines.push("");
  guide.steps.forEach((step, index) => {
    lines.push(`${index + 1}. **${step.title}** _(${step.actor === "you" ? "You" : step.actor === "agent" ? "Agent" : "You or agent"})_`);
    lines.push(`   ${step.detail}`);
    if (step.whyNotAgent) lines.push(`   Why not the agent: ${step.whyNotAgent}`);
    if (step.url) lines.push(`   Link: ${step.url}`);
  });
  lines.push("");

  lines.push("## Where it breaks");
  lines.push("");
  for (const blocker of guide.blockers) {
    lines.push(`### ${blocker.title}`);
    lines.push("");
    lines.push(blocker.detail);
    lines.push("");
    lines.push(`**Fix:** ${blocker.fix}`);
    if (blocker.escalateWhen) lines.push(`**Escalate when:** ${blocker.escalateWhen}`);
    lines.push("");
  }

  lines.push("## Testing notes");
  lines.push("");
  for (const item of guide.testMode) {
    lines.push(`### ${item.title}`);
    lines.push("");
    lines.push(item.detail);
    lines.push("");
    lines.push(`**Fix:** ${item.fix}`);
    lines.push("");
  }

  lines.push("## Evidence summary");
  lines.push("");
  const groups = [
    ["Tested", guide.evidenceSummary.tested],
    ["Sourced", guide.evidenceSummary.sourced],
    ["Reported", guide.evidenceSummary.reported],
    ["Inferred", guide.evidenceSummary.inferred],
    ["Unknown", guide.evidenceSummary.unknown],
  ] as const;
  for (const [label, items] of groups) {
    if (!items.length) continue;
    lines.push(`### ${label}`);
    for (const item of items) lines.push(`- ${item}`);
    lines.push("");
  }

  lines.push("## Sources");
  lines.push("");
  const citationStats = getSourceCitationStats(guide);
  for (const source of guide.sources) {
    const trust = assessSourceTrust(source, guide, citationStats.get(source.id));
    const factorText = trust.factors
      .filter((factor) => factor.points !== 0)
      .slice(0, 5)
      .map((factor) => `${factor.label} (${factor.points > 0 ? "+" : ""}${factor.points})`)
      .join("; ");
    lines.push(
      `- [${source.title}](${source.url}) — ${source.kind}, trust ${trust.score}/100 (${trust.label}), fetched ${source.fetchedAt}, cited by ${trust.citedClaims} claim(s), ${trust.quoteLinkedClaims} quote-linked. ${trust.summary}${factorText ? ` Factors: ${factorText}.` : ""}`,
    );
  }
  lines.push("");
  lines.push(
    "> Trust scores source authority from observable signals (publisher/domain match, documentation surface, OAuth relevance, HTTPS, recency, citation/quote linkage). It is separate from quote verification and never upgrades a claim's evidence tag.",
  );
  lines.push("");
  lines.push("## Claim ledger");
  lines.push("");
  for (const claim of collect(guide)) {
    lines.push(`### ${claim.label}`);
    lines.push("");
    lines.push(claim.text);
    lines.push("");
    lines.push(`Evidence: **${tagLabels[claim.evidence.tag]}**${claim.evidence.confidence ? ` · confidence: **${claim.evidence.confidence}**` : ""}${claim.evidence.quote ? ` — “${claim.evidence.quote}”` : ""}${claim.evidence.note ? ` (${claim.evidence.note})` : ""}`);
    lines.push("");
  }
  lines.push("---");
  lines.push("");
  lines.push(
    `Generated from ${guide.sources.length} sources. ${guide.meta.reviewed ? "Human-reviewed." : "Machine-generated and not reviewed."} Shared from OAuth Onramp.`,
  );
  lines.push("");
  return lines.join("\n");
}

function collect(guide: Guide): Array<{ label: string; text: string; evidence: Guide["summary"]["evidence"] }> {
  const rows: Array<{ label: string; text: string; evidence: Guide["summary"]["evidence"] }> = [
    { label: "Summary", text: guide.summary.text, evidence: guide.summary.evidence },
    { label: "Difficulty", text: guide.decision.tierReason.text, evidence: guide.decision.tierReason.evidence },
    { label: "Internal use", text: guide.decision.internalUse.text, evidence: guide.decision.internalUse.evidence },
    { label: "Public distribution", text: guide.decision.publicUse.text, evidence: guide.decision.publicUse.evidence },
    { label: "Managed auth", text: guide.decision.managedAuth.note, evidence: guide.decision.managedAuth.evidence },
    { label: "Need your own app", text: guide.decision.needOwnApp.text, evidence: guide.decision.needOwnApp.evidence },
    { label: "Account", text: guide.requirements.account.text, evidence: guide.requirements.account.evidence },
    { label: "App type", text: guide.requirements.appType.text, evidence: guide.requirements.appType.evidence },
    { label: "Redirect URIs", text: guide.requirements.redirectUris.notes.text, evidence: guide.requirements.redirectUris.notes.evidence },
    { label: "PKCE", text: guide.requirements.pkce.text, evidence: guide.requirements.pkce.evidence },
    { label: "Tokens", text: guide.requirements.tokenLifetime.text, evidence: guide.requirements.tokenLifetime.evidence },
  ];
  for (const scope of guide.requirements.scopes) {
    rows.push({ label: `Scope: ${scope.scope}`, text: scope.why, evidence: scope.evidence });
  }
  for (const step of guide.steps) {
    rows.push({ label: `Step: ${step.title}`, text: step.detail, evidence: step.evidence });
  }
  for (const blocker of guide.blockers) {
    rows.push({ label: `Blocker: ${blocker.title}`, text: `${blocker.detail} Fix: ${blocker.fix}`, evidence: blocker.evidence });
  }
  for (const item of guide.testMode) {
    rows.push({ label: `Test: ${item.title}`, text: `${item.detail} Fix: ${item.fix}`, evidence: item.evidence });
  }
  return rows;
}
