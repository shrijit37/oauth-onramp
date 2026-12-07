import { githubGuide } from "./github";
import { slackGuide } from "./slack";
import { googleGuide } from "./google";
import { hubspotGuide } from "./hubspot";
import { linearGuide } from "./linear";
import type { Guide } from "@/lib/schema";
import { collectClaims } from "@/lib/utils";

export const guides: Guide[] = [
  githubGuide,
  slackGuide,
  googleGuide,
  hubspotGuide,
  linearGuide,
];

export const guideBySlug = new Map(guides.map((guide) => [guide.slug, guide]));

export const libraryStats = {
  guides: guides.length,
  sources: guides.reduce((total, guide) => total + guide.sources.length, 0),
  claims: guides.reduce((total, guide) => total + collectClaims(guide).length, 0),
  noApproval: guides.filter((guide) => guide.decision.providerWait.daysMax === 0).length,
  managed: guides.filter((guide) => guide.decision.managedAuth.status === "available").length,
};
