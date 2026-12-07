import type { Metadata } from "next";
import { Suspense } from "react";
import { ResearchClient } from "@/components/research-client";

export const metadata: Metadata = {
  title: "Research an app live",
  description:
    "Give the agent an app name or website. It reads the provider's OAuth documentation and builds an evidence-tagged setup guide in real time.",
};

export default function ResearchPage() {
  return (
    <Suspense fallback={<div className="mx-auto w-full max-w-6xl px-5 pt-14 sm:px-8"><p className="text-sm text-muted">Loading researcher…</p></div>}>
      <ResearchClient />
    </Suspense>
  );
}
