import * as cheerio from "cheerio";

const UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 OAuthOnramp/1.0";

export type FetchedDoc = {
  ok: boolean;
  url: string;
  finalUrl?: string;
  title: string;
  text: string;
  via?: "direct" | "jina" | "markdown";
  error?: string;
  /** Page's own last-updated date (ISO date) when the page publishes one. */
  updatedAt?: string;
};

function toIsoDate(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const time = Date.parse(value);
  if (Number.isNaN(time)) return undefined;
  return new Date(time).toISOString().slice(0, 10);
}

function updatedAtFromHtml($: cheerio.CheerioAPI, html: string): string | undefined {
  const meta =
    $('meta[property="article:modified_time"]').attr("content") ||
    $('meta[property="og:updated_time"]').attr("content") ||
    $('meta[name="last-modified"]').attr("content") ||
    $('meta[property="article:published_time"]').attr("content");
  const jsonLd = html.match(/"dateModified"\s*:\s*"([^"]+)"/i)?.[1];
  return toIsoDate(meta || jsonLd);
}

function updatedAtFromMarkdown(text: string): string | undefined {
  const frontmatter = text.match(/^(?:last_updated|last-modified|updated|date):\s*"?(\d{4}-\d{2}-\d{2})/im)?.[1];
  const inline = text.match(/last (?:updated|modified|reviewed)[:\s]+([A-Z][a-z]+ \d{1,2},? \d{4}|\d{4}-\d{2}-\d{2})/i)?.[1];
  return toIsoDate(frontmatter || inline);
}

export function cleanText(value: string): string {
  return value
    .replace(/\r/g, "")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Cheerio-based article extraction (replaces JSDOM+Readability, whose
 * dependency chain crashes under Vercel's serverless require).
 * Picks the longest main-content container; falls back to full body text.
 */
function extractHtmlText(html: string): { title: string; text: string; updatedAt?: string } {
  const $ = cheerio.load(html);
  const updatedAt = updatedAtFromHtml($, html);
  const title = $("head title").first().text().replace(/\s+/g, " ").trim() || $("h1").first().text().replace(/\s+/g, " ").trim();
  $("script, style, noscript, svg, nav, aside, form, footer, [role='navigation'], [aria-label*='breadcrumb' i]").remove();
  $("body *").append(" ");
  const bodyText = cleanText($("body").text());

  const candidateSelectors = ["main", "article", "[role='main']", ".prose", ".markdown-body", ".docs-content", ".post-content", "#content", ".content"];
  let best = "";
  for (const selector of candidateSelectors) {
    $(selector).each((_i, el) => {
      const text = cleanText($(el).text());
      if (text.length > best.length) best = text;
    });
  }
  const text = best.length >= bodyText.length * 0.35 && best.length > 200 ? best : bodyText;
  return { title, text, updatedAt };
}

function titleFromMarkdown(text: string): string | undefined {
  const match = text.match(/^#\s+(.+)$/m);
  return match?.[1]?.trim();
}

async function directFetch(url: string): Promise<FetchedDoc> {
  const res = await fetch(url, {
    redirect: "follow",
    headers: {
      "user-agent": UA,
      accept: "text/html,application/xhtml+xml,application/xml;q=0.9,text/markdown;q=0.8,*/*;q=0.5",
      "accept-language": "en-US,en;q=0.9",
    },
    signal: AbortSignal.timeout(18_000),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  const type = res.headers.get("content-type") ?? "";
  const body = await res.text();

  if (type.includes("markdown") || url.endsWith(".md")) {
    return {
      ok: true,
      url,
      finalUrl: res.url,
      title: titleFromMarkdown(body) ?? url,
      text: cleanText(body),
      via: "markdown",
      updatedAt: updatedAtFromMarkdown(body),
    };
  }

  if (type.includes("html")) {
    const { title, text, updatedAt } = extractHtmlText(body);
    return {
      ok: text.length > 200,
      url,
      finalUrl: res.url,
      title: title || url,
      text,
      via: "direct",
      updatedAt,
    };
  }

  const text = cleanText(body);
  return {
    ok: text.length > 200,
    url,
    finalUrl: res.url,
    title: url,
    text,
    via: "direct",
  };
}

async function jinaFetch(url: string): Promise<FetchedDoc> {
  const res = await fetch(`https://r.jina.ai/${url}`, {
    headers: {
      "user-agent": UA,
      accept: "text/plain",
    },
    signal: AbortSignal.timeout(25_000),
  });
  if (!res.ok) throw new Error(`Jina HTTP ${res.status}`);
  const body = await res.text();
  const title = body.match(/^Title:\s*(.+)$/m)?.[1]?.trim();
  const marker = body.indexOf("Markdown Content:");
  const text = cleanText(marker >= 0 ? body.slice(marker + "Markdown Content:".length) : body);
  const updatedAt =
    toIsoDate(body.match(/^(?:Modified Time|Last Modified|Updated):\s*(.+)$/m)?.[1]?.trim()) ??
    updatedAtFromMarkdown(text);
  return {
    ok: text.length > 200,
    url,
    finalUrl: res.url,
    title: title || url,
    text,
    via: "jina",
    updatedAt,
  };
}

export function canonicalFetchUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.hostname === "docs.composio.dev" && !parsed.pathname.endsWith(".md")) {
      parsed.pathname = `${parsed.pathname.replace(/\/$/, "")}.md`;
      return parsed.toString();
    }
  } catch {
    // leave as-is
  }
  return url;
}

export async function fetchDoc(url: string, retry = true): Promise<FetchedDoc> {
  const target = canonicalFetchUrl(url);
  try {
    const doc = await directFetch(target);
    if (doc.ok && doc.text.length >= 1200) return doc;
    if (doc.ok && doc.text.length > 300) {
      // Thin direct extraction (common on JS-heavy doc sites): try the
      // reader service and keep whichever text is longer.
      try {
        const jina = await jinaFetch(target);
        if (jina.ok && jina.text.length > doc.text.length) return jina;
      } catch {
        // keep the direct result
      }
      return doc;
    }
  } catch {
    // fall through
  }
  try {
    const doc = await jinaFetch(target);
    if (doc.ok) return doc;
    return doc;
  } catch (error) {
    if (retry) {
      try {
        const doc = await jinaFetch(target);
        if (doc.ok) return doc;
      } catch {
        // ignore
      }
    }
    return {
      ok: false,
      url: target,
      title: target,
      text: "",
      error: error instanceof Error ? error.message : "Fetch failed",
    };
  }
}
