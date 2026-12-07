import type { Guide, Source } from "./schema";
import { collectClaims } from "./utils";

/**
 * Documentation source trust assessment.
 *
 * This is deliberately separate from quote verification:
 * - Trust scoring estimates how much authority a *source* deserves, from
 *   observable signals (publisher/domain relationship, documentation surface,
 *   OAuth relevance, HTTPS, recency at verification time, and how the guide
 *   actually cites the source).
 * - Quote verification proves that specific wording exists on the fetched
 *   page. A high-trust source can still be stale or irrelevant, and a
 *   low-trust source can still contain a true sentence.
 *
 * The score is a transparent heuristic, not a probability and not a truth
 * guarantee. Every point comes with a human-readable factor.
 *
 * Trust never upgrades a claim's evidence tag. It only helps readers decide
 * how much weight to put on a sourced claim before opening the source.
 */

export type SourceTrustTier = "high" | "moderate" | "low" | "very-low";

export type SourceTrustFactor = {
  label: string;
  detail: string;
  points: number;
  kind: "positive" | "negative" | "neutral";
};

export type SourceCitationStats = {
  citedClaims: number;
  quoteLinkedClaims: number;
};

export type SourceTrustAssessment = {
  score: number;
  tier: SourceTrustTier;
  label: string;
  summary: string;
  factors: SourceTrustFactor[];
  citedClaims: number;
  quoteLinkedClaims: number;
  domainMatch: boolean;
};

export const sourceTrustTierLabels: Record<SourceTrustTier, string> = {
  high: "High",
  moderate: "Moderate",
  low: "Low",
  "very-low": "Very low",
};

const SECOND_LEVEL_SUFFIXES = new Set(["co", "com", "org", "net", "ac", "gov", "edu"]);

export function registrableDomainFromHost(hostname: string): string {
  const parts = hostname.toLowerCase().replace(/^www\./, "").split(".").filter(Boolean);
  if (parts.length <= 2) return parts.join(".");
  const tail = parts.slice(-3);
  if (SECOND_LEVEL_SUFFIXES.has(tail[1]) && tail[2].length === 2) return tail.join(".");
  return parts.slice(-2).join(".");
}

function parseUrl(value: string): URL | null {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

function ageInDays(fetchedAt: string, referenceDate: string): number | null {
  const fetched = Date.parse(fetchedAt);
  const reference = Date.parse(referenceDate);
  if (Number.isNaN(fetched) || Number.isNaN(reference)) return null;
  return Math.max(0, Math.floor((reference - fetched) / 86_400_000));
}

/** Per-source citation counts derived from the guide's claims. */
export function getSourceCitationStats(guide: Guide): Map<string, SourceCitationStats> {
  const stats = new Map<string, SourceCitationStats>();
  for (const source of guide.sources) {
    stats.set(source.id, { citedClaims: 0, quoteLinkedClaims: 0 });
  }
  for (const { claim } of collectClaims(guide)) {
    const sourceId = claim.evidence.sourceId;
    if (!sourceId) continue;
    const entry = stats.get(sourceId) ?? { citedClaims: 0, quoteLinkedClaims: 0 };
    entry.citedClaims += 1;
    if (claim.evidence.quote?.trim()) entry.quoteLinkedClaims += 1;
    stats.set(sourceId, entry);
  }
  return stats;
}

const BAD_PATH =
  /\/(login|signin|sign-in|pricing|signup|downloads?|careers|blog|features|solutions|customers?|legal|privacy|terms)(\/|$)/i;
const COMMUNITY_HOST =
  /(reddit|stackoverflow|stackexchange|medium\.com|youtube|quora|wikipedia|wikihow|\.wiki$)/i;

export function assessSourceTrust(
  source: Source,
  guide: Guide,
  providedStats?: SourceCitationStats,
): SourceTrustAssessment {
  const factors: SourceTrustFactor[] = [];
  const add = (label: string, detail: string, points: number) => {
    factors.push({
      label,
      detail,
      points,
      kind: points > 0 ? "positive" : points < 0 ? "negative" : "neutral",
    });
  };

  const sourceUrl = parseUrl(source.url);
  const appUrl = parseUrl(guide.app.website);
  const sourceHost = sourceUrl?.hostname.toLowerCase() ?? "";
  const sourceDomain = sourceHost ? registrableDomainFromHost(sourceHost) : "";
  const appDomain = appUrl ? registrableDomainFromHost(appUrl.hostname) : "";
  const domainMatch = Boolean(sourceDomain && appDomain && sourceDomain === appDomain);
  const isComposioHost = /(^|\.)composio\.(dev|com)$/.test(sourceHost);
  const isCommunityHost = COMMUNITY_HOST.test(sourceHost);

  // Providers also publish docs on sibling domains (e.g. Slack's docs live on
  // docs.slack.dev while the app domain is slack.com). Same brand label on a
  // documentation-looking host is a slightly weaker match than the exact
  // registrable domain, but it is still a publisher match.
  const brandLabel = (host: string) => {
    const parts = host.split(".").filter(Boolean);
    if (parts.length < 2) return parts[0] ?? "";
    const tail = parts.slice(-3);
    return tail.length === 3 && SECOND_LEVEL_SUFFIXES.has(tail[1]) && tail[2].length === 2 ? tail[0] : parts[parts.length - 2];
  };
  const brandMatch = Boolean(
    sourceHost && appUrl && brandLabel(sourceHost) && brandLabel(sourceHost) === brandLabel(appUrl.hostname.toLowerCase()),
  );

  // 1. Declared publisher type. This is a prior, not a verdict: the domain
  //    checks below can contradict it (and do, loudly, when they disagree).
  if (source.kind === "official") {
    add("Official publisher (declared)", "The guide labels this a provider-published source.", 45);
  } else if (source.kind === "composio") {
    add(
      "Composio documentation (declared)",
      "First-party for Composio managed-auth status and the Composio setup path; secondary for the provider's own OAuth rules.",
      38,
    );
  } else {
    add("Community or third-party source (declared)", "Not published by the provider or Composio.", 20);
  }

  // 2. Does the host actually belong to the app/provider (or to Composio)?
  if (domainMatch) {
    add("Publisher domain match", `${sourceHost} belongs to the ${guide.app.name} domain (${appDomain}).`, 20);
  } else if (brandMatch) {
    add(
      "Same-brand documentation domain",
      `${sourceHost} shares the “${brandLabel(sourceHost)}” brand label with the ${guide.app.name} domain, on a different registrable domain.`,
      14,
    );
  } else if (source.kind === "composio" && isComposioHost) {
    add("Composio domain", `${sourceHost} is a Composio documentation host.`, 10);
  } else if (source.kind === "official") {
    add(
      "Publisher domain mismatch",
      `${sourceHost || "unknown host"} does not match the ${guide.app.name} domain (${appDomain || "unknown"}). An “official” label from an unrelated domain should not be trusted at face value.`,
      -25,
    );
  } else if (source.kind === "composio") {
    add("Labelled Composio but hosted elsewhere", `${sourceHost} is not a Composio host.`, -15);
  } else if (isComposioHost) {
    add("Composio host, community label", `${sourceHost} is a Composio documentation host.`, 5);
  }

  // 3. Is this a documentation surface, or marketing/help-centre chrome?
  const path = (sourceUrl?.pathname ?? "").toLowerCase();
  const isDocSurface =
    /(^|\.)(developers?|docs?|api|help|support)\./.test(sourceHost) ||
    /\/(docs|documentation|developers?|api|help|support|hc)\//.test(path);
  if (isDocSurface && !isComposioHost) {
    add("Documentation surface", "Host or path looks like developer/API documentation rather than marketing material.", 8);
  }
  if (path === "/" || path === "") {
    add("Landing page", "The URL is a site root, not a documentation page about setup.", -14);
  } else if (BAD_PATH.test(path)) {
    add("Non-documentation path", "Login, pricing, blog, download or legal pages rarely state OAuth setup rules.", -14);
  }

  // 4. OAuth relevance of the URL/title itself.
  const relevanceText = `${source.url} ${source.title}`.toLowerCase();
  let relevance = 0;
  if (/(oauth|authentication|authoriz|callback|redirect|scope|token)/.test(relevanceText)) relevance += 6;
  if (/(create|register|getting-started|getting_started|guide|setup|integration)/.test(relevanceText)) relevance += 2;
  if (relevance > 0) {
    add("OAuth relevance", "URL or title mentions OAuth/authentication or setup steps.", Math.min(8, relevance));
  }

  if (isCommunityHost) {
    add("Community discussion host", `${sourceHost} hosts user discussion, not authoritative provider documentation.`, -10);
  }

  // 5. Transport.
  if (sourceUrl?.protocol === "https:") {
    add("HTTPS", "Fetched over HTTPS.", 3);
  } else if (sourceUrl?.protocol === "http:") {
    add("Plain HTTP", "The source URL is not HTTPS.", -10);
  }

  // 6. Freshness at the guide's verification date.
  const age = ageInDays(source.fetchedAt, guide.meta.lastVerified);
  if (age !== null) {
    if (age <= 30) add("Recently fetched", `Fetched ${source.fetchedAt}, within ${age} day(s) of verification.`, 5);
    else if (age <= 180) add("Fetched this verification cycle", `Fetched ${source.fetchedAt} (${age} days before verification).`, 3);
    else if (age <= 365) add("Aging source", `Fetched ${source.fetchedAt} (${age} days before verification).`, 0);
    else add("Stale fetch", `Fetched ${source.fetchedAt} (${age} days before verification); re-verify before relying on it.`, -8);
  }

  // 7. How the guide actually uses the source.
  const stats = providedStats ?? getSourceCitationStats(guide).get(source.id) ?? { citedClaims: 0, quoteLinkedClaims: 0 };
  if (stats.citedClaims > 0) {
    add(
      "Citation linkage",
      `Cited by ${stats.citedClaims} claim(s) in this guide, ${stats.quoteLinkedClaims} with a verbatim quote.`,
      Math.min(8, stats.citedClaims * 2),
    );
    const ratio = stats.quoteLinkedClaims / stats.citedClaims;
    if (ratio >= 0.75) {
      add("Quote coverage", "Most citations from this source carry literal quotes.", 4);
    } else if (ratio >= 0.5) {
      add("Quote coverage", "About half of this source's citations carry literal quotes.", 2);
    } else if (stats.quoteLinkedClaims > 0) {
      add("Thin quote coverage", "Most citations from this source do not carry a literal quote.", -4);
    } else {
      add("No quote linkage", "This source is cited without any verbatim quote, so its claims could not be quote-checked.", -6);
    }
  } else {
    add("Unused in claims", "Fetched during research but no claim in this guide cites it.", -6);
  }

  let score = factors.reduce((total, factor) => total + factor.points, 0);

  // Caps keep the declared label from laundering a mismatched source, and
  // keep community sources below provider documentation no matter how often
  // they are cited.
  const publisherMatch = domainMatch || brandMatch;
  if (source.kind === "community") score = Math.min(score, 59);
  if (source.kind === "official" && !publisherMatch && !isComposioHost) score = Math.min(score, 45);
  if (source.kind === "composio" && !isComposioHost) score = Math.min(score, 49);
  score = Math.max(0, Math.min(100, Math.round(score)));

  const tier: SourceTrustTier = score >= 80 ? "high" : score >= 60 ? "moderate" : score >= 40 ? "low" : "very-low";
  const positives = factors.filter((factor) => factor.points > 0).slice(0, 2).map((factor) => factor.label.toLowerCase());
  const negatives = factors.filter((factor) => factor.points < 0);
  const summary =
    negatives.length && source.kind === "official" && !publisherMatch && !isComposioHost
      ? "Treat cautiously: the declared “official” label is not backed by a matching publisher domain."
      : tier === "high"
        ? `Strong source: ${positives.join(" and ") || "authoritative publisher signals"}.`
        : tier === "moderate"
          ? `Usable source with limits: ${positives.join(" and ") || "mixed signals"}.`
          : tier === "low"
            ? `Weak source: ${negatives[0]?.label.toLowerCase() || "limited trust signals"}. Corroborate elsewhere.`
            : `Very weak source: ${negatives[0]?.label.toLowerCase() || "few trust signals"}. Do not rely on it alone.`;

  return {
    score,
    tier,
    label: sourceTrustTierLabels[tier],
    summary,
    factors,
    citedClaims: stats.citedClaims,
    quoteLinkedClaims: stats.quoteLinkedClaims,
    domainMatch: Boolean(publisherMatch || (source.kind === "composio" && isComposioHost)),
  };
}

export function averageSourceTrust(guide: Guide): number {
  if (!guide.sources.length) return 0;
  const stats = getSourceCitationStats(guide);
  const total = guide.sources.reduce(
    (sum, source) => sum + assessSourceTrust(source, guide, stats.get(source.id)).score,
    0,
  );
  return Math.round(total / guide.sources.length);
}
