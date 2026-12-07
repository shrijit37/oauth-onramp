import type { Claim, Evidence, EvidenceTag, Guide, Source } from "@/lib/schema";

export const VERIFIED_AT = "2026-12-07";

export function source(
  id: string,
  title: string,
  url: string,
  kind: Source["kind"],
  fetchedAt = VERIFIED_AT,
): Source {
  return { id, title, url, kind, fetchedAt };
}

export function ev(
  tag: EvidenceTag,
  sourceId?: string,
  quote?: string,
  note?: string,
): Evidence {
  return { tag, sourceId, quote, note };
}

export function claim(
  text: string,
  tag: EvidenceTag,
  sourceId?: string,
  quote?: string,
  note?: string,
): Claim {
  return { text, evidence: ev(tag, sourceId, quote, note) };
}

export function tierReason(text: string, sourceId: string, quote: string): Claim {
  return claim(text, "sourced", sourceId, quote);
}

export type GuideDraft = Omit<Guide, "evidenceSummary"> & {
  evidenceSummary?: Guide["evidenceSummary"];
};

export function finalizeGuide(draft: GuideDraft): Guide {
  return {
    ...draft,
    evidenceSummary: draft.evidenceSummary ?? {
      tested: [],
      sourced: [],
      reported: [],
      inferred: [],
      unknown: [],
    },
  };
}
