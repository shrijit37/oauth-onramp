import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Claim, Evidence, Guide } from "./schema";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function countLabel(min: number, max: number) {
  if (min === max) return `${min} min`;
  if (max < 60) return `${min}–${max} min`;
  const fmt = (m: number) => {
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return rem ? `${h}h ${rem}m` : `${h}h`;
  };
  return `${fmt(min)}–${fmt(max)}`;
}

export function daysLabel(min: number | null, max: number | null) {
  if (min === null && max === null) return "Not published";
  if (min !== null && max !== null) {
    if (min === max) return `${min} day${min === 1 ? "" : "s"}`;
    return `${min}–${max} days`;
  }
  if (min !== null) return `≥ ${min} days`;
  return `≤ ${max} days`;
}

export function sourceFor(guide: Guide, evidence: Evidence) {
  if (!evidence.sourceId) return undefined;
  return guide.sources.find((source) => source.id === evidence.sourceId);
}

export function collectClaims(guide: Guide): Array<{ label: string; claim: Claim | { text: string; evidence: Evidence } }> {
  const claims: Array<{ label: string; claim: Claim }> = [
    { label: "Summary", claim: guide.summary },
    { label: "Difficulty", claim: guide.decision.tierReason },
    { label: "Internal use", claim: guide.decision.internalUse },
    { label: "Public use", claim: guide.decision.publicUse },
    { label: "Need your own app", claim: guide.decision.needOwnApp },
    { label: "Account", claim: guide.requirements.account },
    { label: "App type", claim: guide.requirements.appType },
    { label: "Redirect URIs", claim: guide.requirements.redirectUris.notes },
    { label: "PKCE", claim: guide.requirements.pkce },
    { label: "Token lifetime", claim: guide.requirements.tokenLifetime },
  ];

  guide.requirements.scopes.forEach((scope) => {
    claims.push({
      label: `Scope: ${scope.scope}`,
      claim: { text: `${scope.why}${scope.reviewTrigger ? " Review trigger." : ""}`, evidence: scope.evidence },
    });
  });

  guide.steps.forEach((step) => {
    claims.push({
      label: `Step: ${step.title}`,
      claim: { text: step.detail, evidence: step.evidence },
    });
  });

  guide.blockers.forEach((blocker) => {
    claims.push({
      label: `Blocker: ${blocker.title}`,
      claim: { text: `${blocker.detail} Fix: ${blocker.fix}`, evidence: blocker.evidence },
    });
  });

  guide.testMode.forEach((item) => {
    claims.push({
      label: `Test mode: ${item.title}`,
      claim: { text: `${item.detail} Fix: ${item.fix}`, evidence: item.evidence },
    });
  });

  return claims;
}

export function evidenceCounts(guide: Guide) {
  const counts = {
    tested: 0,
    sourced: 0,
    reported: 0,
    inferred: 0,
    unknown: 0,
  };
  const claims = collectClaims(guide);
  for (const { claim } of claims) {
    counts[claim.evidence.tag] += 1;
  }
  return counts;
}

export function toSentence(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return trimmed;
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

export function plural(count: number, one: string, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`;
}
