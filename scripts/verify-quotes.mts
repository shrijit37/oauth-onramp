/**
 * Quote verifier: re-fetches every source cited by the curated guides and
 * checks that each `sourced` quote is a literal substring of the fetched
 * page text (whitespace-normalised). Exits non-zero on any failure.
 *
 * Usage: pnpm verify:quotes
 */
import * as cheerio from "cheerio";
import { guides } from "../data/guides/index.js";
import { collectClaims } from "../lib/utils.js";
import { assessSourceTrust } from "../lib/source-trust.js";
import type { Guide } from "../lib/schema.js";

const UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 OAuthOnramp/1.0";

function normalize(value: string): string {
  return value
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1") // markdown links keep their text
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/\(\s+/g, "(")
    .replace(/\s+\)/g, ")")
    .replace(/[*`_]/g, "")
    .replace(/\|/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function canonical(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.hostname === "docs.composio.dev" && !parsed.pathname.endsWith(".md")) {
      parsed.pathname = `${parsed.pathname.replace(/\/$/, "")}.md`;
      return parsed.toString();
    }
  } catch {
    // ignore
  }
  return url;
}

async function fetchHaystacks(url: string): Promise<string> {
  const target = canonical(url);
  const parts: string[] = [];

  // 1. Direct fetch: markdown as-is, HTML stripped to text.
  try {
    const res = await fetch(target, {
      headers: { "user-agent": UA, accept: "text/html,text/markdown,*/*;q=0.5" },
      signal: AbortSignal.timeout(25_000),
    });
    if (res.ok) {
      const body = await res.text();
      const type = res.headers.get("content-type") ?? "";
      if (type.includes("html")) {
        const $ = cheerio.load(body);
        $("script, style, noscript, svg").remove();
        // Element-boundary spaces: table cells / headings are separate
        // elements, and their text concatenates without any separator.
        $("body *").append(" ");
        parts.push(normalize($("body").text()));
      } else {
        parts.push(normalize(body));
      }
    }
  } catch {
    // fall through to Jina
  }

  // 2. Jina reader fallback (covers login-walled / JS-heavy doc sites).
  try {
    const res = await fetch(`https://r.jina.ai/${target}`, {
      headers: { "user-agent": UA },
      signal: AbortSignal.timeout(30_000),
    });
    if (res.ok) {
      const body = await res.text();
      const marker = body.indexOf("Markdown Content:");
      parts.push(normalize(marker >= 0 ? body.slice(marker + "Markdown Content:".length) : body));
    }
  } catch {
    // ignore
  }

  return parts.join("\n");
}

type Failure = { guide: string; label: string; quote: string; sourceUrl: string; hint?: string };

/** Finds the page window with the highest word overlap with the quote, to help fix drifted quotes. */
function bestWindow(haystack: string, quote: string): string | undefined {
  const quoteWords = new Set(quote.toLowerCase().split(/\W+/).filter((word) => word.length > 2));
  if (!quoteWords.size || !haystack) return undefined;
  const words = haystack.split(" ");
  const width = Math.max(quote.split(" ").length, 8);
  let bestScore = 0;
  let bestStart = -1;
  for (let i = 0; i + width <= words.length; i += 4) {
    let score = 0;
    for (let j = i; j < i + width; j += 1) {
      if (quoteWords.has(words[j].toLowerCase().replace(/[^\w]/g, ""))) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestStart = i;
    }
  }
  if (bestStart < 0) return undefined;
  return words.slice(bestStart, bestStart + width).join(" ");
}

async function main() {
  const failures: Failure[] = [];
  const quoteOutcomes = new Map<string, { checked: number; passed: number }>();
  let checked = 0;
  let skipped = 0;

  for (const guide of guides as Guide[]) {
    const haystacks = new Map<string, string>();
    for (const source of guide.sources) {
      haystacks.set(source.id, await fetchHaystacks(source.url));
    }
    for (const { label, claim } of collectClaims(guide)) {
      const evidence = claim.evidence;
      if (evidence.tag !== "sourced" || !evidence.quote || !evidence.sourceId) {
        if (evidence.tag === "sourced" && evidence.quote) skipped += 1;
        continue;
      }
      checked += 1;
      const haystack = haystacks.get(evidence.sourceId) ?? "";
      const quote = normalize(evidence.quote);
      const outcomeKey = `${guide.slug}:${evidence.sourceId}`;
      const outcome = quoteOutcomes.get(outcomeKey) ?? { checked: 0, passed: 0 };
      outcome.checked += 1;
      if (haystack.includes(quote)) outcome.passed += 1;
      quoteOutcomes.set(outcomeKey, outcome);
      if (!haystack.includes(quote)) {
        const source = guide.sources.find((item) => item.id === evidence.sourceId);
        failures.push({
          guide: guide.slug,
          label,
          quote,
          sourceUrl: source?.url ?? evidence.sourceId,
          hint: bestWindow(haystack, quote),
        });
      }
    }
  }

  console.log(`Checked ${checked} sourced quotes across ${guides.length} guides.`);
  if (skipped) console.log(`Skipped ${skipped} sourced claims without a quote/sourceId.`);

  // Per-source report: trust (authority heuristic) is kept separate from the
  // quote-verification outcome measured just above.
  console.log("\nSource trust & quote verification:");
  for (const guide of guides as Guide[]) {
    for (const source of guide.sources) {
      const trust = assessSourceTrust(source, guide);
      const outcome = quoteOutcomes.get(`${guide.slug}:${source.id}`) ?? { checked: 0, passed: 0 };
      console.log(
        `- [${guide.slug}] ${source.title} — trust ${trust.score}/100 (${trust.label}), kind=${source.kind}, quotes verified ${outcome.passed}/${outcome.checked}, cited by ${trust.citedClaims} claim(s)`,
      );
    }
  }
  if (failures.length) {
    console.error(`\n${failures.length} quote(s) NOT found on their source page:\n`);
    for (const failure of failures) {
      console.error(`- [${failure.guide}] ${failure.label}`);
      console.error(`  quote: ${failure.quote.slice(0, 200)}`);
      console.error(`  source: ${failure.sourceUrl}`);
      if (failure.hint) console.error(`  closest on page: ${failure.hint.slice(0, 300)}`);
      console.error("");
    }
    process.exit(1);
  }
  console.log("All sourced quotes verified against fetched page text.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
