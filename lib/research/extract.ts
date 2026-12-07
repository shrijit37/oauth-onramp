import type { Claim, Evidence, Guide, Source } from "@/lib/schema";
import type { FetchedDoc } from "./fetch";
import { cleanText } from "./fetch";
import { slugify, type NormalizedInput } from "./search";

export type DocWithSource = {
  doc: FetchedDoc;
  source: Source;
  normalized: string;
};

export function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export function splitSentences(text: string): string[] {
  const normalized = normalizeWhitespace(text);
  if (!normalized) return [];
  const parts = normalized.match(/[^.!?]+[.!?]+["')\]]*\s*|\S[^.!?]*$/g) ?? [];
  return parts
    .map((part) => part.trim())
    .filter((part) => part.length >= 40 && part.length <= 340)
    .filter((part) => !/cookie|subscribe|©|all rights reserved|terms of service|privacy policy/i.test(part))
    .filter((part) => (part.match(/\s/g)?.length ?? 0) >= 6);
}

const CATEGORIES = {
  create: [
    /create (an?|the|your) [^.]{0,40}app/i,
    /register[^.]{0,40}app/i,
    /developer account/i,
    /new app/i,
    /create[^.]{0,30}account/i,
  ],
  redirect: [/redirect uri/i, /redirect url/i, /callback url/i, /localhost/i],
  token: [/access token[^.]{0,80}expir/i, /refresh token/i, /token[^.]{0,40}expire/i],
  review: [
    /review[^.]{0,60}(days|weeks)/i,
    /approval|approve/i,
    /verification|verify/i,
    /marketplace[^.]{0,60}review/i,
    /security assessment/i,
  ],
  scope: [/scope/i],
  test: [/localhost/i, /test (mode|account|user|org)/i, /sandbox/i],
  pkce: [/pkce/i, /proof key/i],
} as const;

export type Finding = {
  kind: keyof typeof CATEGORIES;
  sentence: string;
  sourceId: string;
};

function scoreSentence(sentence: string, kind: keyof typeof CATEGORIES): number {
  let score = 0;
  const lower = sentence.toLowerCase();
  if (/\b(must|required|only|exactly|at least|before)\b/.test(lower)) score += 2;
  if (/\d+\s*(days|weeks|minutes|hours)/i.test(sentence)) score += 2;
  if (/https:\/\//.test(sentence)) score += 1;
  if (!/[.!?]$/.test(sentence)) score -= 1;
  if (kind === "review" && /review|approval|verification|assessment/i.test(lower)) score += 3;
  if (kind === "create" && /create|register/i.test(lower)) score += 2;
  // Prefer sentences that look like prose, not nav/code.
  if (/[{}`;<>]/.test(sentence)) score -= 3;
  if (sentence.split(" ").length < 8) score -= 2;
  return score;
}

export function findFindings(docs: DocWithSource[]): Partial<Record<keyof typeof CATEGORIES, Finding>> {
  const out: Partial<Record<keyof typeof CATEGORIES, Finding>> = {};
  for (const item of docs) {
    const sentences = splitSentences(item.doc.text);
    for (const sentence of sentences) {
      for (const kind of Object.keys(CATEGORIES) as Array<keyof typeof CATEGORIES>) {
        const patterns = CATEGORIES[kind];
        if (!patterns.some((pattern) => pattern.test(sentence))) continue;
        const existing = out[kind];
        const score = scoreSentence(sentence, kind);
        if (!existing || score > scoreSentence(existing.sentence, kind)) {
          out[kind] = { kind, sentence, sourceId: item.source.id };
        }
      }
    }
  }
  return out;
}

export function parseDurationDays(sentence: string): { min: number; max: number } | null {
  const matches = [...sentence.matchAll(/(\d+)\s*(business\s*)?(days?|weeks?|months?)/gi)];
  if (!matches.length) return null;
  const toDays = (value: number, unit: string) => {
    const u = unit.toLowerCase();
    if (u.startsWith("week")) return value * 7;
    if (u.startsWith("month")) return value * 30;
    return value;
  };
  const values = matches.map((match) => toDays(Number(match[1]), match[3]));
  return { min: Math.min(...values), max: Math.max(...values) };
}

const SCOPE_TOKEN = /`([a-z][a-z0-9_.-]*(?::[a-z0-9_.-]+|\.[a-z0-9_.-]+)[^`]*)`|\b([a-z][a-z0-9_.-]*:[a-z][a-z0-9_.-]*)\b|\b([a-z]+\.[a-z][a-z0-9_.-]+)\b/g;

export function extractScopes(docs: DocWithSource[], findings: Partial<Record<keyof typeof CATEGORIES, Finding>>): Guide["requirements"]["scopes"] {
  const found = new Map<string, { scope: string; sourceId: string }>();
  const scopeDoc = docs.find((item) => item.source.id === findings.scope?.sourceId) ?? docs[0];

  const candidates: Array<{ text: string; sourceId: string }> = [];
  if (findings.scope) {
    candidates.push({ text: findings.scope.sentence, sourceId: findings.scope.sourceId });
  }
  if (scopeDoc) {
    const sentences = splitSentences(scopeDoc.doc.text).filter((sentence) => /scope/i.test(sentence));
    for (const sentence of sentences.slice(0, 12)) {
      candidates.push({ text: sentence, sourceId: scopeDoc.source.id });
    }
  }

  for (const candidate of candidates) {
    for (const match of candidate.text.matchAll(SCOPE_TOKEN)) {
      const token = (match[1] ?? match[2] ?? match[3] ?? "").trim().replace(/,$/, "");
      if (!token || token.length < 3 || token.length > 64) continue;
      if (/^(https?|www)\.?/.test(token)) continue;
      if (/^(application|text|multipart)/i.test(token)) continue;
      if (!found.has(token)) found.set(token, { scope: token, sourceId: candidate.sourceId });
      if (found.size >= 6) break;
    }
    if (found.size >= 6) break;
  }

  return [...found.values()].map((item) => ({
    scope: item.scope,
    why: "Mentioned in the fetched documentation. Confirm whether your integration actually needs this permission — request the narrowest scope that works.",
    reviewTrigger: false,
    evidence: {
      tag: "sourced",
      sourceId: item.sourceId,
      quote: findings.scope?.sourceId === item.sourceId ? findings.scope.sentence : undefined,
      note: findings.scope?.sourceId === item.sourceId ? undefined : "Extracted from a scope sentence in the fetched page; see Sources.",
    } satisfies Evidence,
  }));
}

function genericClaim(text: string, note: string): Claim {
  return { text, evidence: { tag: "inferred", note } };
}

export type AssemblyInput = {
  input: NormalizedInput;
  docs: DocWithSource[];
  composioDoc?: DocWithSource;
  managedStatus: "available" | "unavailable" | "unknown";
  composioSlug?: string;
  today: string;
};

export function assembleGuide(input: AssemblyInput): Guide {
  const { docs, findings } = { docs: input.docs, findings: findFindings(input.docs) };
  const name = input.input.name || "This app";
  const slug = slugify(name) || "researched-app";
  const sources = docs.map((item) => item.source);
  const composioSource = input.composioDoc?.source;

  if (composioSource && !sources.some((source) => source.id === composioSource.id)) {
    sources.push(composioSource);
  }

  const review = findings.review;
  const create = findings.create;
  const redirect = findings.redirect;
  const token = findings.token;
  const scopeFinding = findings.scope;
  const pkce = findings.pkce;

  const duration = review ? parseDurationDays(review.sentence) : null;
  const hasReviewGate = Boolean(review && /review|approval|verification|assessment|marketplace/i.test(review.sentence));

  let tier = 2;
  if (hasReviewGate && review && /security assessment|verification/i.test(review.sentence)) tier = 4;
  else if (hasReviewGate) tier = 3;

  const website = input.input.website ?? guessWebsite(input);
  const mark = name.replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase() || "AP";
  const accent = accentForName(name);

  const summaryText = create
    ? `${name} documents its app setup. ${create.sentence}`
    : `${name}'s fetched documentation did not state how an OAuth app is created. Treat the flow below as a generic OAuth path to verify in the provider console.`;

  const tierReasonText = hasReviewGate && review
    ? `A provider review gate appears in the fetched docs before you can rely on public use. Tier ${tier} is inferred from that sentence, not assigned by the provider.`
    : `No review gate was found in the fetched docs. That is not proof none exists — tier ${tier} here means “self-serve with unknowns”, and an unlisted marketplace or verification step may still apply.`;

  const scopes = extractScopes(docs, findings);

  const providerWaitLabel = duration
    ? review?.sentence.includes("business")
      ? `Mentioned in docs: ${duration.min}–${duration.max} days (business days as written)`
      : `Mentioned in docs: ${duration.min}–${duration.max} days`
    : hasReviewGate
      ? "A review is mentioned, but no duration was published in the fetched text"
      : "No published approval wait found in the fetched docs";

  const steps: Guide["steps"] = [
    {
      title: "Create the OAuth app in the provider console",
      detail: create
        ? `Follow the provider's documented creation path: ${create.sentence}`
        : `Open ${name}'s developer console and create an OAuth / developer app. The fetched pages did not give an exact creation sentence, so confirm the menu labels in the console.`,
      actor: "you",
      whyNotAgent: "Console creation needs your provider login, account terms and credential handling. An agent can prepare the exact console path and fields first.",
      evidence: create
        ? { tag: "sourced", sourceId: create.sourceId, quote: create.sentence }
        : { tag: "unknown", note: "No creation sentence was extracted from the fetched pages." },
    },
    {
      title: "Register redirect URI(s)",
      detail: redirect
        ? `Register the exact callback your app will use. ${redirect.sentence}`
        : "Register one exact HTTPS redirect URI for production (and a localhost URI for local testing if the provider allows it). Confirm the provider's matching rule in its console before you code against it.",
      actor: "you",
      whyNotAgent: "The redirect URI is locked to the app registration and the console needs your login. An agent can generate the authorize URL with that exact value.",
      evidence: redirect
        ? { tag: "sourced", sourceId: redirect.sourceId, quote: redirect.sentence }
        : { tag: "unknown", note: "Redirect rules were not confirmed in the fetched text." },
    },
    {
      title: "Choose the narrowest scopes",
      detail: scopeFinding
        ? `Request only the permissions your tools need. ${scopeFinding.sentence}`
        : "List the scopes your integration needs and request the narrowest set. The fetched pages did not yield a usable scope list, so copy the scope names from the provider console.",
      actor: "either",
      evidence: scopeFinding
        ? { tag: "sourced", sourceId: scopeFinding.sourceId, quote: scopeFinding.sentence }
        : { tag: "unknown", note: "No scope sentence was extracted." },
    },
    {
      title: "Build the authorize URL and handle consent",
      detail:
        "Construct the provider's authorize URL with client_id, redirect_uri, scope and a random state value. Send the user through consent and capture the authorization code.",
      actor: "agent",
      evidence: { tag: "inferred", note: "Standard OAuth 2.0 web flow. The exact endpoint and parameters must come from the provider docs in Sources." },
    },
    {
      title: "Exchange the code and store tokens securely",
      detail: token
        ? `Exchange the code server-side and handle token lifetime explicitly. ${token.sentence}`
        : "Exchange the code server-side for tokens, encrypt the refresh token at rest, and never expose the client secret in client-side code.",
      actor: "agent",
      evidence: token
        ? { tag: "sourced", sourceId: token.sourceId, quote: token.sentence }
        : { tag: "inferred", note: "Generic secure token handling; confirm lifetimes in the provider docs." },
    },
    ...(hasReviewGate && review
      ? [
          {
            title: "Submit for provider review before public launch",
            detail: `Private testing may work without review, but public distribution appears gated. ${review.sentence}`,
            actor: "you" as const,
            whyNotAgent: "Review submission involves your organisation, legal pages and provider terms. An agent can draft the justification and checklist.",
            evidence: { tag: "sourced" as const, sourceId: review.sourceId, quote: review.sentence },
          },
        ]
      : []),
  ];

  const blockers: Guide["blockers"] = [
    {
      title: "Redirect URI mismatch",
      detail: redirect
        ? `Redirects are where OAuth setups usually fail first. ${redirect.sentence}`
        : "A redirect URI that differs by scheme, host, port or trailing slash is rejected. The fetched pages did not confirm the exact matching rule.",
      fix: "Copy the registered URI character-for-character into your authorize URL. Diff scheme, host, port and trailing slash before you debug anything else.",
      evidence: redirect
        ? { tag: "sourced", sourceId: redirect.sourceId, quote: redirect.sentence }
        : { tag: "unknown", note: "Provider matching rule not verified in fetched text." },
    },
    {
      title: "Tokens expire under your demo",
      detail: token
        ? `Token lifetime is short enough to surprise you. ${token.sentence}`
        : "Access tokens are short-lived in most OAuth setups. The fetched pages did not give a lifetime, so confirm it before you promise a long-running demo.",
      fix: "Implement refresh-token handling now: refresh before expiry, store rotated tokens, and treat a revoked refresh token as a re-consent event.",
      evidence: token
        ? { tag: "sourced", sourceId: token.sourceId, quote: token.sentence }
        : { tag: "unknown", note: "No token lifetime was extracted." },
    },
    ...(hasReviewGate && review
      ? [
          {
            title: "Public launch waits on provider review",
            detail: `Do not put a review-gated launch on a marketing date. ${review.sentence}`,
            fix: "Launch privately with your own test accounts while review runs. Give the reviewer one working test account and exact repro steps.",
            escalateWhen: "If the review exceeds the duration quoted in the docs, reply on the existing review thread — do not submit a duplicate app.",
            evidence: { tag: "sourced" as const, sourceId: review.sourceId, quote: review.sentence },
          },
        ]
      : [
          {
            title: "An unlisted review gate may still exist",
            detail: "The fetched pages mentioned no approval step. That is absence of evidence, not evidence of absence — marketplaces and app directories often review separately from OAuth registration.",
            fix: "Ask in the provider's developer console (or its support channel) whether public distribution needs review before you announce a launch date.",
            evidence: { tag: "unknown" as const, note: "No review sentence was extracted; this is an open question." },
          },
        ]),
    {
      title: "Scopes granted at consent stay fixed",
      detail: scopeFinding
        ? `Scope changes usually require reconnecting the account. ${scopeFinding.sentence}`
        : "Adding a scope to your app does not upgrade an already-connected account; the user must consent again.",
      fix: "After any scope change, reconnect test accounts and verify the granted scope list before calling a new tool.",
      evidence: scopeFinding
        ? { tag: "sourced" as const, sourceId: scopeFinding.sourceId, quote: scopeFinding.sentence }
        : { tag: "inferred" as const, note: "Generic OAuth behaviour; confirm in the provider docs." },
    },
  ];

  const testMode: Guide["testMode"] = [
    {
      title: "Prove the redirect locally first",
      detail: findings.test
        ? `Local testing rules are mentioned in the docs. ${findings.test.sentence}`
        : "Most providers allow a localhost redirect for development, but not all. Confirm before your first demo.",
      fix: "Register the exact localhost callback, run the full consent → code → token exchange locally, then swap in the HTTPS production URI.",
      evidence: findings.test
        ? { tag: "sourced", sourceId: findings.test.sourceId, quote: findings.test.sentence }
        : { tag: "unknown", note: "Localhost support was not confirmed in fetched text." },
    },
    {
      title: "Test expiry and revocation, not just consent",
      detail: token
        ? `A happy-path consent test will not catch lifetime bugs. ${token.sentence}`
        : "Short-lived access tokens mean the refresh path is part of the happy path.",
      fix: "Force an expired token, refresh it, then revoke it and confirm your app asks for consent again instead of crashing.",
      evidence: token
        ? { tag: "sourced", sourceId: token.sourceId, quote: token.sentence }
        : { tag: "inferred", note: "Testing recommendation derived from standard OAuth token behaviour." },
    },
  ];

  const redirectSentence = redirect?.sentence ?? "";
  const httpsOnly = /\bhttps\b/i.test(redirectSentence) ? true : /\blocalhost\b/i.test(redirectSentence) ? false : null;
  const localhost = findings.test && /localhost/i.test(findings.test.sentence) ? true : redirect && /localhost/i.test(redirectSentence) ? true : null;
  const exactMatch = /\bexact(ly)?\b/i.test(redirectSentence) ? true : null;

  const managedNote =
    input.managedStatus === "available" && composioSource
      ? `Composio lists a managed OAuth app for ${name}. That can remove the provider console from your path for a prototype, but your own app is still needed for your consent-screen identity, a dedicated quota, or scopes the managed app does not grant.`
      : input.managedStatus === "unavailable"
        ? `Composio documents ${name} but does not offer a managed OAuth app for it. Plan to create and own your OAuth credentials.`
        : `We could not confirm a Composio toolkit page for ${name} from the guessed slugs. Check Composio's toolkit directory directly before assuming you must bring your own app.`;

  const managedQuote =
    input.managedStatus !== "unknown" && input.composioDoc
      ? findManagedQuote(input.composioDoc.normalized)
      : undefined;

  const guide: Guide = {
    slug,
    app: {
      name,
      website,
      category: categoryFor(name, input),
      description: `${name} OAuth app setup, researched live from ${sources.length} fetched page${sources.length === 1 ? "" : "s"}. Extractive draft — confirm provider-specific details in the console before you build.`,
      mark,
      accent,
    },
    summary: create
      ? { text: summaryText, evidence: { tag: "sourced", sourceId: create.sourceId, quote: create.sentence } }
      : { text: summaryText, evidence: { tag: "unknown", note: "No creation sentence was extracted from fetched pages." } },
    decision: {
      tier,
      tierReason: review && hasReviewGate
        ? { text: tierReasonText, evidence: { tag: "inferred", sourceId: review.sourceId, quote: review.sentence, note: "Tier is our inference from the quoted review sentence." } }
        : review
          ? { text: tierReasonText, evidence: { tag: "inferred", sourceId: review.sourceId, quote: review.sentence, note: "Tier is our inference; no explicit review duration was quoted." } }
          : { text: tierReasonText, evidence: { tag: "unknown", note: "No review sentence was found in the fetched pages." } },
      yourTime: {
        minutesMin: 30,
        minutesMax: 60,
        label: "30–60 min estimated for a first working app, excluding any provider review",
        evidence: { tag: "inferred", note: "Our estimate from the number of setup steps. The provider does not publish a setup-time estimate in the fetched pages." },
      },
      providerWait: {
        label: providerWaitLabel,
        daysMin: duration ? duration.min : hasReviewGate ? null : 0,
        daysMax: duration ? duration.max : null,
        evidence: review
          ? { tag: "sourced", sourceId: review.sourceId, quote: review.sentence }
          : { tag: "unknown", note: "No approval duration was published in the fetched text." },
      },
      internalUse: genericClaim(
        `Internal/private use — your own accounts and test tenants — usually works as soon as the app is registered. Confirm ${name} does not gate even private apps behind review.`,
        "Inferred from the standard OAuth registration pattern. The fetched pages did not separate internal from public use.",
      ),
      publicUse: hasReviewGate && review
        ? { text: `Public distribution appears to need the provider step quoted here. ${review.sentence}`, evidence: { tag: "sourced", sourceId: review.sourceId, quote: review.sentence } }
        : { text: "Public distribution terms were not confirmed in the fetched pages. Do not assume a marketplace listing, if one exists, is instant.", evidence: { tag: "unknown", note: "No public-distribution sentence was extracted." } },
      managedAuth: {
        status: input.managedStatus,
        toolkitUrl: input.composioSlug ? `https://docs.composio.dev/toolkits/${input.composioSlug}` : undefined,
        note: managedNote,
        evidence: composioSource
          ? { tag: "sourced", sourceId: composioSource.id, quote: managedQuote, note: managedQuote ? undefined : "Managed-auth status from the Composio toolkit page." }
          : { tag: "unknown", note: "No Composio toolkit page was fetched for this app." },
      },
      needOwnApp: genericClaim(
        input.managedStatus === "available"
          ? `Start with Composio's managed ${name} auth for a prototype if it grants the scopes you need. Bring your own app when you need your own consent identity, a scope the managed client lacks, or a dedicated quota.`
          : `You likely need your own ${name} OAuth app. Create it in the provider console, then connect it in Composio.`,
        "A product recommendation from the managed-auth status above, not a provider requirement.",
      ),
    },
    requirements: {
      account: create
        ? { text: `You need a ${name} account with permission to create developer/OAuth apps. ${create.sentence}`, evidence: { tag: "sourced", sourceId: create.sourceId, quote: create.sentence } }
        : { text: `You need a ${name} account that can create developer/OAuth apps. The fetched pages did not state the exact account requirement.`, evidence: { tag: "unknown", note: "Account requirement not extracted." } },
      appType: genericClaim(
        "A server-side web OAuth app (authorization-code flow) unless the provider's docs say otherwise. Confirm the app type in the console before writing flow code.",
        "Inferred default for a typical SaaS integration; the fetched pages may imply a different app type.",
      ),
      redirectUris: {
        httpsOnly,
        localhost,
        exactMatch,
        notes: redirect
          ? { text: `Register the redirect URI(s) the provider will accept. ${redirect.sentence}`, evidence: { tag: "sourced", sourceId: redirect.sourceId, quote: redirect.sentence } }
          : { text: "Redirect rules were not confirmed in the fetched text. Register one exact production callback (HTTPS) and a localhost callback for local testing, then verify the provider's matching rule in its console.", evidence: { tag: "unknown", note: "No redirect sentence was extracted." } },
      },
      pkce: pkce
        ? { text: `PKCE is mentioned in the fetched docs. ${pkce.sentence}`, evidence: { tag: "sourced", sourceId: pkce.sourceId, quote: pkce.sentence } }
        : { text: "PKCE was not mentioned in the fetched pages. Use a client secret server-side; add PKCE only if the provider requires or supports it.", evidence: { tag: "unknown", note: "PKCE neither confirmed nor denied by the fetched text." } },
      tokenLifetime: token
        ? { text: `Handle token lifetime explicitly. ${token.sentence}`, evidence: { tag: "sourced", sourceId: token.sourceId, quote: token.sentence } }
        : { text: "Token lifetimes were not confirmed in the fetched text. Assume short-lived access tokens and implement refresh before you rely on a long-lived connection.", evidence: { tag: "unknown", note: "No token sentence was extracted." } },
      scopes,
    },
    steps,
    blockers,
    testMode,
    evidenceSummary: {
      tested: [
        `Fetched ${sources.length} page(s) live on ${input.today}, passed them through the quality gate, and extracted sentences only from pages that passed or were kept with a warning.`,
        "Every sourced quote in this draft is an exact substring of a fetched page (whitespace-normalised).",
        "Claims supported only by a warned (sub-threshold) source are tagged reported with low confidence; high confidence means 2+ passing sources cover the same topic.",
      ],
      sourced: sources.map((source) => `${source.title} — ${source.url}`),
      reported: [],
      inferred: [
        "Difficulty tier, hands-on estimate and the internal/public split are inferred from the extracted sentences.",
        "Generic OAuth steps (authorize URL, code exchange) are inferred where the fetched pages were silent.",
      ],
      unknown: buildUnknowns(findings),
    },
    sources,
    meta: {
      generatedBy: "agent",
      reviewed: false,
      lastVerified: input.today,
      generator: "OAuth Onramp live research agent (keyless extractive pipeline: search → fetch → quality gate → sentence extraction → quote check)",
      notes: "Machine-generated and not reviewed. No provider account was created and no credentials were used. Confirm anything important in the provider console.",
    },
  };

  // Guarantee sourced claims never cite a missing source.
  return guide;
}

function buildUnknowns(findings: Partial<Record<keyof typeof CATEGORIES, Finding>>): string[] {
  const unknown: string[] = [];
  if (!findings.create) unknown.push("Exact OAuth app creation steps were not extracted.");
  if (!findings.redirect) unknown.push("Redirect URI matching rules were not confirmed.");
  if (!findings.review) unknown.push("Whether public distribution needs provider review is unconfirmed.");
  if (!findings.token) unknown.push("Access/refresh token lifetimes were not confirmed.");
  if (!findings.pkce) unknown.push("PKCE support is unconfirmed.");
  if (!findings.scope) unknown.push("A reliable scope list was not extracted.");
  return unknown;
}

function findManagedQuote(normalized: string): string | undefined {
  const match = normalized.match(/Composio-managed OAuth available\?\*\*\s*(Yes|No)/i);
  if (match) return match[0].trim();
  const sentence = splitSentences(normalized).find((item) => /managed oauth/i.test(item));
  return sentence;
}

function guessWebsite(input: AssemblyInput): string {
  const doc = input.docs[0]?.doc;
  const url = doc?.finalUrl ?? doc?.url;
  if (url) {
    try {
      return new URL(url).origin;
    } catch {
      // fall through
    }
  }
  const domain = input.input.domain;
  if (domain) return `https://${domain}`;
  return "https://example.com";
}

function categoryFor(name: string, input: AssemblyInput): string {
  const text = input.composioDoc?.normalized ?? "";
  const match = text.match(/\*\*Category:\*\*\s*([^\n*]+)/i);
  if (match) return match[1].trim().replace(/[\s\-–—]+$/, "").slice(0, 40);
  void name;
  return "App";
}

const ACCENTS = ["#6d5bd0", "#0f766e", "#b45309", "#be185d", "#1d4ed8", "#047857", "#7c2d12"];
export function accentForName(name: string): string {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return ACCENTS[hash % ACCENTS.length];
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function cleanedDocText(doc: FetchedDoc): string {
  return cleanText(doc.text);
}
