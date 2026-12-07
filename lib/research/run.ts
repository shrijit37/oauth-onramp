import type { Source } from "@/lib/schema";
import { fetchDoc, type FetchedDoc } from "./fetch";
import { assembleGuide, todayISO, type DocWithSource } from "./extract";
import {
  bingSearch,
  braveSearch,
  domainStem,
  normalizeInput,
  probeDeveloperPortal,
  registrableDomain,
  scoreResult,
  slugify,
  type SearchResult,
} from "./search";
import type { ResearchEvent } from "./types";
import { guideSchema } from "@/lib/schema";

type Emit = (event: ResearchEvent) => void;

function sourceFromDoc(id: string, doc: FetchedDoc, kind: Source["kind"]): Source {
  return {
    id,
    title: doc.title || doc.finalUrl || doc.url,
    url: doc.finalUrl ?? doc.url,
    kind,
    fetchedAt: todayISO(),
  };
}

function normalizeText(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

async function probeComposio(
  input: ReturnType<typeof normalizeInput>,
  emit: Emit,
): Promise<{ doc?: DocWithSource; slug?: string; status: "available" | "unavailable" | "unknown" }> {
  const candidates = new Set<string>();
  const add = (value?: string) => {
    if (value) {
      const slug = slugify(value);
      if (slug) candidates.add(slug);
    }
  };
  add(input.name);
  add(domainStem(input.domain));
  add(input.raw);
  // Gmail-style compounds: last word often the toolkit slug.
  const words = input.name.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length > 1) add(words[words.length - 1]);

  for (const slug of [...candidates].slice(0, 4)) {
    emit({ type: "step", id: "composio", label: `Checking Composio toolkit: ${slug}`, status: "start" });
    const doc = await fetchDoc(`https://docs.composio.dev/toolkits/${slug}`);
    if (doc.ok && /(Composio-managed OAuth available|## Frequently|# )/i.test(doc.text) && doc.text.length > 800) {
      const normalized = normalizeText(doc.text);
      const match = normalized.match(/Composio-managed OAuth available\?\*\*\s*(Yes|No)/i);
      const status = match ? (match[1].toLowerCase() === "yes" ? "available" : "unavailable") : "unknown";
      const source = sourceFromDoc(`composio-${slug}`, doc, "composio");
      // Canonical non-.md URL for humans.
      source.url = `https://docs.composio.dev/toolkits/${slug}`;
      emit({ type: "source", source });
      emit({
        type: "step",
        id: "composio",
        label: `Composio toolkit found (${status === "available" ? "managed auth available" : status === "unavailable" ? "no managed auth" : "status unclear"})`,
        status: "done",
      });
      return { doc: { doc, source, normalized }, slug, status };
    }
  }

  // Fallback: search Composio docs via Bing for the exact toolkit slug.
  try {
    const results = await bingSearch(`site:docs.composio.dev toolkits ${input.name}`, 6);
    const hit = results.find((result) => /docs\.composio\.dev\/toolkits\/[a-z0-9-]+/.test(result.url));
    const slugMatch = hit?.url.match(/toolkits\/([a-z0-9-]+)/i);
    if (slugMatch) {
      const slug = slugMatch[1];
      const doc = await fetchDoc(`https://docs.composio.dev/toolkits/${slug}`);
      if (doc.ok && doc.text.length > 800) {
        const normalized = normalizeText(doc.text);
        const match = normalized.match(/Composio-managed OAuth available\?\*\*\s*(Yes|No)/i);
        const status = match ? (match[1].toLowerCase() === "yes" ? "available" : "unavailable") : "unknown";
        const source = sourceFromDoc(`composio-${slug}`, doc, "composio");
        source.url = `https://docs.composio.dev/toolkits/${slug}`;
        emit({ type: "source", source });
        emit({ type: "step", id: "composio", label: "Composio toolkit found via search", status: "done" });
        return { doc: { doc, source, normalized }, slug, status };
      }
    }
  } catch {
    // ignore — reported as unknown below
  }

  emit({ type: "step", id: "composio", label: "No Composio toolkit page confirmed", status: "warn", detail: "Managed-auth status will be marked unknown." });
  return { status: "unknown" };
}

function pickDocResults(results: SearchResult[], domain: string | undefined, name: string, limit: number): SearchResult[] {
  const scored = results
    .map((result) => ({ result, score: scoreResult(result, { domain, name }) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);
  const picked: SearchResult[] = [];
  const seen = new Set<string>();
  for (const { result } of scored) {
    const key = result.url.split("#")[0];
    if (seen.has(key)) continue;
    seen.add(key);
    picked.push(result);
    if (picked.length >= limit) break;
  }
  return picked;
}

export async function runResearch(raw: string, emit: Emit): Promise<void> {
  const input = normalizeInput(raw);
  if (!input.name) {
    emit({ type: "error", message: "Enter an app name or website first." });
    return;
  }

  emit({
    type: "step",
    id: "start",
    label: `Researching ${input.name}${input.domain ? ` (${input.domain})` : ""}`,
    status: "done",
    detail: "Keyless pipeline: Bing search → direct fetch → Jina fallback → extractive assembly.",
  });

  // 1. Composio probe (parallel with search below is sequential for clarity of the timeline).
  const composio = await probeComposio(input, emit);

  // 2. Search official docs (Brave + Bing), then probe the developer portal.
  emit({ type: "step", id: "search", label: "Searching for official OAuth documentation", status: "start" });
  let domain = input.domain;
  let results: SearchResult[] = [];
  const queries = [
    `${input.name} OAuth create app developer documentation`,
    `${input.name} OAuth redirect URI scopes tokens`,
    `${input.name} "OAuth apps" developer authentication`,
    ...(domain ? [`site:${domain} OAuth developer`] : []),
  ];
  for (const query of queries) {
    try {
      const found = await braveSearch(query, 8);
      results = [...results, ...found];
      if (found.length && !domain) {
        domain = registrableDomain(found[0].url) ?? domain;
      }
    } catch {
      // try next engine/query
    }
  }
  for (const query of queries.slice(0, 2)) {
    try {
      const found = await bingSearch(query, 8);
      results = [...results, ...found];
      if (found.length && !domain) {
        domain = registrableDomain(found[0].url) ?? domain;
      }
    } catch {
      // try next query
    }
  }
  if (domain) {
    try {
      const portal = await probeDeveloperPortal(domain);
      if (portal.length) {
        emit({ type: "step", id: "portal", label: `Developer portal probe found ${portal.length} OAuth page(s)`, status: "done" });
        results = [...portal, ...results];
      }
    } catch {
      // portal probe is best-effort
    }
  }
  // Dedupe by URL.
  const deduped = [...new Map(results.map((result) => [result.url, result])).values()];
  emit({
    type: "step",
    id: "search",
    label: `Found ${deduped.length} candidate pages`,
    status: deduped.length ? "done" : "warn",
    detail: deduped.length ? undefined : "Search returned nothing usable; the guide will be mostly unknowns.",
  });

  const picked = pickDocResults(deduped, domain, input.name, 5);

  // 3. Fetch picked pages.
  emit({ type: "step", id: "fetch", label: "Fetching documentation pages", status: "start" });
  const docs: DocWithSource[] = [];
  const seenFinal = new Set<string>();
  let index = 0;
  for (const result of picked) {
    index += 1;
    const doc = await fetchDoc(result.url);
    if (!doc.ok || doc.text.length < 300) {
      emit({ type: "step", id: `fetch-${index}`, label: `Could not read ${result.title.slice(0, 60)}`, status: "warn" });
      continue;
    }
    const finalKey = (doc.finalUrl ?? doc.url).split("#")[0];
    if (seenFinal.has(finalKey)) continue;
    seenFinal.add(finalKey);
    const finalUrl = doc.finalUrl ?? doc.url;
    const host = (() => {
      try {
        return new URL(finalUrl).hostname.toLowerCase();
      } catch {
        return "";
      }
    })();
    // Publisher classification is based on domain ownership, not on
    // "not Composio": only provider-owned domains earn the `official` label.
    // Everything else (including provider-adjacent help that a guessed domain
    // missed) is labelled community so its trust score starts low and must
    // earn its way up through relevance/citations — and even then the
    // community cap in the trust assessment keeps it below provider docs.
    const isComposioHost = /(^|\.)composio\.(dev|com)$/.test(host);
    const providerDomain = registrableDomain(finalUrl);
    // Providers publish docs on sibling domains (docs.slack.dev vs slack.com),
    // so a documentation-looking host carrying the brand label also counts.
    const stem = domain ? domainStem(domain) : undefined;
    const isBrandDocHost = Boolean(
      stem && host.split(".").includes(stem) && /(docs|developers?|api|help|support)/.test(host),
    );
    const isProviderOwned = Boolean(
      domain && (host === domain || host.endsWith(`.${domain}`) || providerDomain === domain || isBrandDocHost),
    );
    const kind: Source["kind"] = isComposioHost ? "composio" : isProviderOwned ? "official" : "community";
    const source = sourceFromDoc(`${kind}-${index}`, doc, kind);
    docs.push({ doc, source, normalized: normalizeText(doc.text) });
    emit({ type: "source", source });
  }
  emit({
    type: "step",
    id: "fetch",
    label: `Read ${docs.length} page(s)`,
    status: docs.length ? "done" : "warn",
  });

  if (!docs.length && !composio.doc) {
    emit({
      type: "error",
      message: `I could not fetch any documentation for “${input.name}”. Try the exact product name or its website (e.g. https://linear.app).`,
    });
    return;
  }

  // 4. Assemble.
  emit({ type: "step", id: "assemble", label: "Extracting claims and assembling the guide", status: "start" });
  const enrichedInput = { ...input, domain: domain ?? input.domain };
  const guide = assembleGuide({
    input: enrichedInput,
    docs,
    composioDoc: composio.doc,
    managedStatus: composio.status,
    composioSlug: composio.slug,
    today: todayISO(),
  });

  // Validate; if assembly produced something invalid, surface the problem instead of a broken guide.
  const parsed = guideSchema.safeParse(guide);
  if (!parsed.success) {
    emit({
      type: "error",
      message: `The draft guide failed validation (${parsed.error.issues[0]?.message ?? "unknown error"}). The fetched sources are listed above; please report this app.`,
    });
    return;
  }

  // Final guard: drop any sourced quote that is not a substring of its fetched page.
  for (const source of guide.sources) {
    void source;
  }
  const allText = new Map<string, string>();
  for (const item of docs) allText.set(item.source.id, item.normalized);
  if (composio.doc) allText.set(composio.doc.source.id, composio.doc.normalized);
  const dropBadQuotes = (evidence: { tag: string; sourceId?: string; quote?: string }) => {
    if (evidence.quote && evidence.sourceId) {
      const haystack = allText.get(evidence.sourceId);
      if (haystack && !haystack.includes(normalizeText(evidence.quote))) {
        evidence.quote = undefined;
        if (evidence.tag === "sourced") evidence.tag = "unknown";
      }
    }
  };
  dropBadQuotes(guide.summary.evidence);
  dropBadQuotes(guide.decision.tierReason.evidence);
  dropBadQuotes(guide.decision.internalUse.evidence);
  dropBadQuotes(guide.decision.publicUse.evidence);
  dropBadQuotes(guide.decision.managedAuth.evidence);
  dropBadQuotes(guide.decision.needOwnApp.evidence);
  dropBadQuotes(guide.decision.providerWait.evidence);
  dropBadQuotes(guide.requirements.account.evidence);
  dropBadQuotes(guide.requirements.appType.evidence);
  dropBadQuotes(guide.requirements.redirectUris.notes.evidence);
  dropBadQuotes(guide.requirements.pkce.evidence);
  dropBadQuotes(guide.requirements.tokenLifetime.evidence);
  for (const scope of guide.requirements.scopes) dropBadQuotes(scope.evidence);
  for (const step of guide.steps) dropBadQuotes(step.evidence);
  for (const blocker of guide.blockers) dropBadQuotes(blocker.evidence);
  for (const item of guide.testMode) dropBadQuotes(item.evidence);

  emit({ type: "step", id: "assemble", label: "Guide assembled and quotes verified against fetched text", status: "done" });
  emit({ type: "guide", guide });
}
