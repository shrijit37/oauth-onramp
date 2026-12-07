import type { Source } from "@/lib/schema";
import { registrableDomainFromHost } from "../source-trust";
import type { FetchedDoc } from "./fetch";

/**
 * Pre-assembly quality gate for live research.
 *
 * Sits between fetch and assembly in run.ts: every fetched page is scored
 * before any of its sentences may enter a guide.
 *
 * - pass (>= GATE_PASS_MIN): sentences may support `sourced` claims.
 * - warn (GATE_WARN_MIN..pass-1): sentences may be quoted but claims are
 *   downgraded to `reported` with low confidence.
 * - drop (< GATE_WARN_MIN): the page is excluded from assembly entirely.
 *
 * Thresholds were tuned on known-good vs known-bad pages (provider OAuth
 * docs vs marketing/landing/help-centre pages for Figma, Zendesk, Linear,
 * Airtable) — see the method page for the calibration examples. Keyword
 * relevance is a proxy: the gate raises trust in the *source*, it does not
 * prove the picked sentence answers the step (sentence scoring in extract.ts
 * and the server-side quote check handle that separately).
 */

export const GATE_PASS_MIN = 65;
export const GATE_WARN_MIN = 50;

export type GateLabel = "pass" | "warn" | "drop";

export type SourceGateFactor = {
  label: string;
  detail: string;
  points: number;
};

export type SourceGateMetrics = {
  textLength: number;
  wordCount: number;
  oauthHits: number;
  appNameHits: number;
  topicCoverage: number; // 0..6 setup topics present
  sentenceCount: number;
  shortLineRatio: number; // 0..1 share of lines under 40 chars (nav proxy)
  updatedAt?: string;
};

export type SourceGateResult = {
  sourceId: string;
  score: number;
  label: GateLabel;
  factors: SourceGateFactor[];
  metrics: SourceGateMetrics;
};

const TOPICS: Array<{ label: string; pattern: RegExp }> = [
  {
    label: "app creation",
    pattern:
      /create[^.]{0,40}(app|application|auth config)|register[^.]{0,40}(app|application)|developer account|new app|custom oauth|auth config/i,
  },
  { label: "redirect/callback", pattern: /redirect|callback/i },
  { label: "tokens", pattern: /access token|refresh token|client secret|api token/i },
  { label: "scopes", pattern: /\bscopes?\b|permissions/i },
  { label: "authorize/consent", pattern: /authoriz|consent|auth config|connect (an?|your) account/i },
  { label: "review/approval", pattern: /review|approval|verification|marketplace/i },
];

function countOccurrences(haystack: string, pattern: RegExp): number {
  return [...haystack.matchAll(pattern)].length;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function brandLabel(host: string): string {
  const parts = host.split(".").filter(Boolean);
  if (parts.length < 2) return parts[0] ?? "";
  return parts[parts.length - 2];
}

export function scoreSourceGate(input: {
  doc: FetchedDoc;
  source: Source;
  appName: string;
  domain?: string;
  today: string;
}): SourceGateResult {
  const { doc, source } = input;
  const factors: SourceGateFactor[] = [];
  const add = (label: string, detail: string, points: number) => {
    if (points !== 0) factors.push({ label, detail, points });
  };

  const url = (() => {
    try {
      return new URL(doc.finalUrl ?? doc.url);
    } catch {
      return null;
    }
  })();
  const host = url?.hostname.toLowerCase() ?? "";
  const path = (url?.pathname ?? "").toLowerCase();
  const sourceDomain = host ? registrableDomainFromHost(host) : "";
  const appDomain = input.domain ? registrableDomainFromHost(input.domain) : "";
  const registrableMatch = Boolean(sourceDomain && appDomain && sourceDomain === appDomain);
  const brandMatch = Boolean(
    host && appDomain && brandLabel(host) && brandLabel(host) === brandLabel(input.domain?.toLowerCase() ?? ""),
  );
  const isComposioHost = /(^|\.)composio\.(dev|com)$/.test(host);
  const publisherMatch = registrableMatch || brandMatch;

  // --- Authority (max 40) ---
  let authority = 0;
  if (source.kind === "official" && publisherMatch) authority = 34;
  else if (source.kind === "official") authority = 12;
  else if (source.kind === "composio" && isComposioHost) authority = 24;
  else if (source.kind === "composio") authority = 10;
  else authority = 8;
  const isDocSurface =
    /(^|\.)(developers?|docs?|api|help|support)\./.test(host) ||
    /\/(docs|documentation|developers?|api|help|support|hc)\//.test(path);
  if (isDocSurface && !isComposioHost) authority += 6;
  // Composio toolkit pages state managed-auth status in a structured header.
  // That is first-party evidence for the managed-auth decision specifically,
  // so it earns authority points even when the page is thin on setup prose.
  const composioManagedHeader = isComposioHost && /Composio-managed OAuth available\?\*\*\s*(Yes|No)/i.test(doc.text.slice(0, 3000));
  if (composioManagedHeader) authority += 8;
  authority = Math.min(40, authority);
  add(
    "Source authority",
    source.kind === "official" && publisherMatch
      ? `Provider-owned documentation host (${host}).`
      : source.kind === "official"
        ? `Labelled official but host ${host} does not match the app domain.`
        : source.kind === "composio"
          ? composioManagedHeader
            ? "Composio toolkit page stating managed-OAuth status in its header: first-party for that decision."
            : "Composio documentation: first-party for managed auth, secondary for provider rules."
          : "Third-party/community page, not a provider documentation host.",
    authority,
  );

  // --- Relevance (max 35): OAuth keywords + app name + topic coverage ---
  const text = doc.text;
  const lower = text.toLowerCase();
  const oauthHits = countOccurrences(lower, /oauth2?\b/g);
  const namePhrase = input.appName.trim().toLowerCase();
  const nameFirstWord = namePhrase.split(/\s+/)[0] ?? "";
  const appNameHits = namePhrase
    ? countOccurrences(lower, new RegExp(escapeRegex(namePhrase), "g")) +
      (nameFirstWord && nameFirstWord !== namePhrase
        ? countOccurrences(lower, new RegExp(`\\b${escapeRegex(nameFirstWord)}\\b`, "g"))
        : 0)
    : 0;
  const topicsPresent = TOPICS.filter((topic) => topic.pattern.test(text)).length;

  let relevance = 0;
  if (oauthHits >= 8) relevance += 12;
  else if (oauthHits >= 4) relevance += 9;
  else if (oauthHits >= 2) relevance += 6;
  else if (oauthHits >= 1) relevance += 3;
  if (appNameHits >= 5) relevance += 8;
  else if (appNameHits >= 2) relevance += 5;
  else if (appNameHits >= 1) relevance += 3;
  relevance += Math.round((topicsPresent / TOPICS.length) * 15);
  add(
    "OAuth relevance",
    `${oauthHits} “oauth” mention(s), ${appNameHits} app-name mention(s), ${topicsPresent}/6 setup topics covered.`,
    Math.min(35, relevance),
  );

  // --- Completeness (max 15): length, prose sentences, nav share ---
  const words = text.split(/\s+/).filter(Boolean);
  const sentenceCount = (text.match(/[^.!?]+[.!?]+["')\]]*\s*/g) ?? []).filter((s) => s.trim().length >= 40).length;
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
  const shortLineRatio = lines.length
    ? lines.filter((line) => line.length < 40).length / lines.length
    : 1;
  let completeness = 0;
  if (text.length >= 4000) completeness += 8;
  else if (text.length >= 2000) completeness += 6;
  else if (text.length >= 1000) completeness += 4;
  else if (text.length >= 500) completeness += 2;
  if (sentenceCount >= 25) completeness += 4;
  else if (sentenceCount >= 12) completeness += 3;
  else if (sentenceCount >= 6) completeness += 2;
  if (shortLineRatio > 0.65) completeness -= 6;
  else if (shortLineRatio > 0.5) completeness -= 3;
  if (path === "/" || path === "") completeness -= 6;
  completeness = Math.max(0, Math.min(15, completeness));
  add(
    "Length & completeness",
    `${text.length} chars, ${sentenceCount} prose sentences, ${Math.round(shortLineRatio * 100)}% short lines (navigation proxy).`,
    completeness,
  );

  // --- Freshness (max 10): the page's own last-updated date when published ---
  let freshness = 0;
  if (doc.updatedAt) {
    const ageYears = (Date.parse(input.today) - Date.parse(doc.updatedAt)) / (365.25 * 86_400_000);
    if (ageYears <= 1) freshness = 10;
    else if (ageYears <= 2) freshness = 7;
    else if (ageYears <= 3) freshness = 5;
    else if (ageYears <= 5) freshness = 3;
    else freshness = 0;
    add("Freshness", `Page last updated ${doc.updatedAt}.`, freshness);
  } else {
    add("Freshness", "Page publishes no last-updated date; fetched today, so freshness is assumed, not proven.", 4);
  }

  const score = Math.max(
    0,
    Math.min(100, Math.round(authority + relevance + completeness + freshness)),
  );
  const label: GateLabel = score >= GATE_PASS_MIN ? "pass" : score >= GATE_WARN_MIN ? "warn" : "drop";

  return {
    sourceId: source.id,
    score,
    label,
    factors,
    metrics: {
      textLength: text.length,
      wordCount: words.length,
      oauthHits,
      appNameHits,
      topicCoverage: topicsPresent,
      sentenceCount,
      shortLineRatio: Math.round(shortLineRatio * 100) / 100,
      updatedAt: doc.updatedAt,
    },
  };
}

export function gateSummary(result: SourceGateResult): string {
  const weakest = [...result.factors].sort((a, b) => a.points - b.points).slice(0, 2);
  return weakest.map((factor) => `${factor.label} (${factor.points})`).join(", ");
}
