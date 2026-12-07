import { z } from "zod";

export const evidenceTagSchema = z.enum([
  "tested",
  "sourced",
  "reported",
  "inferred",
  "unknown",
]);

export type EvidenceTag = z.infer<typeof evidenceTagSchema>;

export const sourceSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  url: z.string().url(),
  kind: z.enum(["official", "composio", "community"]),
  fetchedAt: z.string().min(1),
});

export type Source = z.infer<typeof sourceSchema>;

export const evidenceSchema = z.object({
  tag: evidenceTagSchema,
  sourceId: z.string().optional(),
  quote: z.string().optional(),
  note: z.string().optional(),
  /**
   * Live-agent confidence from the pre-assembly quality gate: `high` when
   * several passing sources independently cover the same step, `medium` for
   * one passing source, `low` when only a warned (< pass threshold) source
   * supports the claim. Absent on curated guides (human-reviewed).
   */
  confidence: z.enum(["high", "medium", "low"]).optional(),
});

export type Evidence = z.infer<typeof evidenceSchema>;

export const claimSchema = z.object({
  text: z.string().min(1),
  evidence: evidenceSchema,
});

export type Claim = z.infer<typeof claimSchema>;

export const stepSchema = z.object({
  title: z.string().min(1),
  detail: z.string().min(1),
  url: z.string().url().optional(),
  actor: z.enum(["you", "agent", "either"]),
  whyNotAgent: z.string().optional(),
  evidence: evidenceSchema,
});

export const blockerSchema = z.object({
  title: z.string().min(1),
  detail: z.string().min(1),
  fix: z.string().min(1),
  escalateWhen: z.string().optional(),
  evidence: evidenceSchema,
});

export const scopeSchema = z.object({
  scope: z.string().min(1),
  why: z.string().min(1),
  reviewTrigger: z.boolean().default(false),
  evidence: evidenceSchema,
});

export const guideSchema = z.object({
  slug: z.string().min(1),
  app: z.object({
    name: z.string().min(1),
    website: z.string().url(),
    category: z.string().min(1),
    description: z.string().min(1),
    mark: z.string().min(1).max(4),
    accent: z.string().min(1),
  }),
  summary: claimSchema,
  decision: z.object({
    tier: z.number().int().min(1).max(4),
    tierReason: claimSchema,
    yourTime: z.object({
      minutesMin: z.number().int().nonnegative(),
      minutesMax: z.number().int().positive(),
      label: z.string().min(1),
      evidence: evidenceSchema,
    }),
    providerWait: z.object({
      label: z.string().min(1),
      daysMin: z.number().int().nonnegative().nullable().default(null),
      daysMax: z.number().int().nonnegative().nullable().default(null),
      evidence: evidenceSchema,
    }),
    internalUse: claimSchema,
    publicUse: claimSchema,
    managedAuth: z.object({
      status: z.enum(["available", "unavailable", "unknown"]),
      toolkitUrl: z.string().url().optional(),
      note: z.string().min(1),
      evidence: evidenceSchema,
    }),
    needOwnApp: claimSchema,
  }),
  requirements: z.object({
    account: claimSchema,
    appType: claimSchema,
    redirectUris: z.object({
      httpsOnly: z.boolean().nullable(),
      localhost: z.boolean().nullable(),
      exactMatch: z.boolean().nullable(),
      notes: claimSchema,
    }),
    pkce: claimSchema,
    tokenLifetime: claimSchema,
    scopes: z.array(scopeSchema),
  }),
  steps: z.array(stepSchema).min(1),
  blockers: z.array(blockerSchema).min(1),
  testMode: z.array(blockerSchema).min(1),
  evidenceSummary: z.object({
    tested: z.array(z.string()),
    sourced: z.array(z.string()),
    reported: z.array(z.string()),
    inferred: z.array(z.string()),
    unknown: z.array(z.string()),
  }),
  sources: z.array(sourceSchema).min(1),
  meta: z.object({
    generatedBy: z.enum(["human", "agent"]),
    reviewed: z.boolean(),
    lastVerified: z.string().min(1),
    generator: z.string().min(1),
    notes: z.string().optional(),
  }),
});

export type Guide = z.infer<typeof guideSchema>;

export const tierLabels: Record<number, string> = {
  1: "Self-serve",
  2: "Self-serve, with quirks",
  3: "Review before public use",
  4: "Verification or security audit",
};

export const tierDescriptions: Record<number, string> = {
  1: "You can create credentials and start testing without asking the provider for permission.",
  2: "You can start, but workspace roles, redirect rules or scope setup will trip people up.",
  3: "Private use is usually fine; public distribution needs a marketplace or directory review.",
  4: "Public use needs provider verification, a security assessment or both.",
};

export const tagLabels: Record<EvidenceTag, string> = {
  tested: "Tested",
  sourced: "Sourced",
  reported: "Reported",
  inferred: "Inferred",
  unknown: "Unknown",
};

export const tagDescriptions: Record<EvidenceTag, string> = {
  tested: "We performed this action and recorded what happened.",
  sourced: "A fetched page says this; the quote is checked against the page text.",
  reported: "A community or third-party source says this, not the provider.",
  inferred: "Our reasoning from the steps or the product, not a provider statement.",
  unknown: "We could not verify this. Treat it as an open question, not a fact.",
};

export function isGuide(value: unknown): value is Guide {
  return guideSchema.safeParse(value).success;
}

export function parseGuide(value: unknown): Guide {
  return guideSchema.parse(value);
}
