import type { Guide, Source } from "@/lib/schema";

export type ResearchStepStatus = "start" | "done" | "warn";

export type ResearchEvent =
  | {
      type: "step";
      id: string;
      label: string;
      status: ResearchStepStatus;
      detail?: string;
    }
  | { type: "source"; source: Source }
  | { type: "guide"; guide: Guide }
  | { type: "error"; message: string };

export type ResearchFinding = {
  kind: "managed" | "create" | "redirect" | "token" | "review" | "scope" | "test";
  sentence: string;
  sourceId: string;
  sourceTitle: string;
  url: string;
};

export type ResearchInput = {
  raw: string;
  name: string;
  website?: string;
  domain?: string;
};
