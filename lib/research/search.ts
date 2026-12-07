import * as cheerio from "cheerio";

const UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 OAuthOnramp/1.0";

export type SearchResult = {
  title: string;
  url: string;
  snippet: string;
};

function decodeBingUrl(href: string): string | null {
  try {
    const url = new URL(href, "https://www.bing.com");
    const u = url.searchParams.get("u");
    if (u && u.startsWith("a1")) {
      const decoded = Buffer.from(u.slice(2), "base64").toString("utf8");
      if (decoded.startsWith("http")) return decoded;
    }
    if (href.startsWith("http")) return href;
  } catch {
    // fall through
  }
  return null;
}

/** Keyless Bing HTML search. Links carry a base64url `u` param we decode. */
export async function bingSearch(query: string, limit = 8): Promise<SearchResult[]> {
  const res = await fetch(
    `https://www.bing.com/search?q=${encodeURIComponent(query)}&count=12`,
    {
      headers: {
        "user-agent": UA,
        "accept-language": "en-US,en;q=0.9",
        accept: "text/html",
      },
      signal: AbortSignal.timeout(20_000),
    },
  );
  if (!res.ok) throw new Error(`Search HTTP ${res.status}`);
  const html = await res.text();
  const $ = cheerio.load(html);
  const out: SearchResult[] = [];
  const seen = new Set<string>();

  $("li.b_algo").each((_i, el) => {
    const anchor = $(el).find("h2 a").first();
    const href = anchor.attr("href");
    if (!href) return;
    const url = decodeBingUrl(href);
    if (!url || seen.has(url)) return;
    seen.add(url);
    const title = anchor.text().replace(/\s+/g, " ").trim();
    const snippet = $(el)
      .find("p")
      .first()
      .text()
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 300);
    if (title && url.startsWith("http")) {
      out.push({ title, url, snippet });
    }
  });

  return out.slice(0, limit);
}

export function registrableDomain(url: string): string | undefined {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    const parts = host.split(".").filter(Boolean);
    if (parts.length < 2) return host || undefined;
    return parts.slice(-2).join(".");
  } catch {
    return undefined;
  }
}

export function domainStem(domain?: string): string | undefined {
  if (!domain) return undefined;
  const stem = domain.replace(/^www\./, "").split(".")[0];
  return stem || undefined;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const BAD_PATH =
  /\/(login|signin|sign-in|pricing|signup|downloads?|register|careers|about|blog|features|solutions|customers?|legal|privacy|terms)(\/|$)/i;

export function scoreResult(result: SearchResult, opts: { domain?: string; name: string }): number {
  let score = 0;
  const url = result.url.toLowerCase();
  const host = (() => {
    try {
      return new URL(result.url).hostname.toLowerCase();
    } catch {
      return "";
    }
  })();
  const title = result.title.toLowerCase();

  if (/developer|docs\.|doc\.|developers\./.test(host)) score += 6;
  if (opts.domain && host === opts.domain) score += 5;
  if (opts.domain && host.endsWith(`.${opts.domain}`)) score += 5;
  if (/oauth|auth/i.test(url)) score += 5;
  if (/oauth/i.test(title)) score += 3;
  if (/create|register|getting-started|guide|token|scope|redirect/i.test(url)) score += 3;
  if (/docs\.composio\.dev/.test(host)) score += 4;
  if (BAD_PATH.test(url)) score -= 8;
  try {
    const parsed = new URL(result.url);
    if ((parsed.pathname === "/" || parsed.pathname === "") && !/developer|docs\./.test(host)) score -= 4;
  } catch {
    // ignore
  }
  if (/wikipedia|wiki/i.test(host)) score -= 6;
  if (/medium|blog\.|youtube|stackoverflow|reddit/i.test(host)) score -= 5;
  const nameLower = opts.name.toLowerCase();
  if (nameLower && (title.includes(nameLower) || host.includes(slugify(nameLower)))) score += 2;
  return score;
}

export type NormalizedInput = {
  raw: string;
  name: string;
  website?: string;
  domain?: string;
};

export function normalizeInput(rawInput: string): NormalizedInput {
  const raw = rawInput.trim().slice(0, 200);
  if (!raw) return { raw, name: "" };

  const looksUrl =
    /^(https?:\/\/)?[a-z0-9-]+\.[a-z]{2,}([/?#\s].*)?$/i.test(raw) ||
    /^https?:\/\//i.test(raw);

  if (looksUrl) {
    try {
      const url = new URL(/^[a-z]+:\/\//i.test(raw) ? raw : `https://${raw}`);
      const domain = registrableDomain(url.toString());
      const stem = domainStem(domain) ?? "";
      const name =
        stem && stem.length > 1
          ? stem.charAt(0).toUpperCase() + stem.slice(1)
          : raw;
      return { raw, name, website: url.origin, domain };
    } catch {
      return { raw, name: raw };
    }
  }

  return { raw, name: raw.replace(/\s+/g, " ").trim() };
}

/**
 * Keyless Brave HTML search. Only direct (non-cloaked) result links are used;
 * `/go/v1/...` cloaked links are skipped because their targets are not
 * recoverable server-side.
 */
export async function braveSearch(query: string, limit = 8): Promise<SearchResult[]> {
  const res = await fetch(
    `https://search.brave.com/search?q=${encodeURIComponent(query)}&source=web`,
    {
      headers: {
        "user-agent": UA,
        "accept-language": "en-US,en;q=0.9",
        accept: "text/html",
      },
      signal: AbortSignal.timeout(20_000),
    },
  );
  if (!res.ok) throw new Error(`Brave search HTTP ${res.status}`);
  const html = await res.text();
  const $ = cheerio.load(html);
  const out: SearchResult[] = [];
  const seen = new Set<string>();

  $("a.title").each((_i, el) => {
    const href = $(el).attr("href");
    if (!href || !href.startsWith("http") || seen.has(href)) return;
    seen.add(href);
    const title = $(el).text().replace(/\s+/g, " ").trim();
    const container = $(el).closest("div.snippet, div[data-type='web'], div");
    const snippet = container
      .find(".snippet-description, .snippet-content, p")
      .first()
      .text()
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 300);
    if (title) out.push({ title, url: href, snippet });
  });

  return out.slice(0, limit);
}

/**
 * Probes well-known developer-portal hosts for a domain and crawls one hop
 * for OAuth/authentication links. This finds e.g.
 * developers.figma.com/docs/rest-api/oauth-apps/ without any search engine.
 */
export async function probeDeveloperPortal(domain: string): Promise<SearchResult[]> {
  const hosts = [
    `https://developers.${domain}/`,
    `https://docs.${domain}/`,
    `https://developer.${domain}/`,
    `https://${domain}/developers`,
  ];
  const found = new Map<string, SearchResult>();
  const visited = new Set<string>();

  async function collectLinks(startUrl: string, depth: number): Promise<void> {
    if (depth < 0 || visited.size > 14) return;
    const key = startUrl.split("#")[0];
    if (visited.has(key)) return;
    visited.add(key);
    let html = "";
    try {
      const res = await fetch(startUrl, {
        headers: { "user-agent": UA, accept: "text/html" },
        redirect: "follow",
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) return;
      html = await res.text();
    } catch {
      return;
    }
    const $ = cheerio.load(html);
    const next: Array<{ url: string; title: string }> = [];
    $("a[href]").each((_i, el) => {
      const href = $(el).attr("href");
      if (!href) return;
      let absolute: string;
      try {
        absolute = new URL(href, startUrl).toString();
      } catch {
        return;
      }
      const clean = absolute.split("#")[0];
      if (!/^https?:/.test(clean)) return;
      const host = (() => {
        try {
          return new URL(clean).hostname;
        } catch {
          return "";
        }
      })();
      const sameSite = host === domain || host.endsWith(`.${domain}`) || host === `developers.${domain}` || host === `docs.${domain}`;
      if (!sameSite) return;
      const startHost = (() => {
        try {
          return new URL(startUrl).hostname;
        } catch {
          return "";
        }
      })();
      if (/oauth|authentication|auth/i.test(clean)) {
        const title = $(el).text().replace(/\s+/g, " ").trim().slice(0, 80) || "OAuth documentation";
        if (!found.has(clean)) found.set(clean, { title, url: clean, snippet: "" });
      } else if (
        depth > 0 &&
        host === startHost &&
        /docs|api|getting-started|guide/i.test(clean) &&
        !BAD_PATH.test(clean.toLowerCase())
      ) {
        next.push({ url: clean, title: $(el).text().replace(/\s+/g, " ").trim().slice(0, 80) });
      }
    });
    // Follow the most promising links first: api/docs paths before anything else.
    const rank = (url: string) => {
      const path = (() => {
        try {
          return new URL(url).pathname.toLowerCase();
        } catch {
          return url.toLowerCase();
        }
      })();
      if (path.includes("api")) return 0;
      if (path.includes("docs")) return 1;
      if (path.includes("auth")) return 2;
      return 3;
    };
    next.sort((a, b) => rank(a.url) - rank(b.url) || a.url.length - b.url.length);
    for (const link of next.slice(0, 6)) {
      await collectLinks(link.url, depth - 1);
      if (found.size >= 4) return;
    }
  }

  for (const host of hosts) {
    await collectLinks(host, 2);
    if (found.size >= 2) break;
  }
  return [...found.values()].slice(0, 4);
}
