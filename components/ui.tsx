import type { EvidenceTag, Guide } from "@/lib/schema";
import { tagDescriptions, tagLabels, tierLabels } from "@/lib/schema";
import type { SourceTrustAssessment } from "@/lib/source-trust";
import { cn } from "@/lib/utils";

export function AppMark({
  app,
  size = "md",
  className,
}: {
  app: Guide["app"];
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizes = {
    sm: "h-8 w-8 text-[10px]",
    md: "h-11 w-11 text-xs",
    lg: "h-16 w-16 text-lg",
  };
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-[4px] border border-ink/20 font-mono font-semibold tracking-tight text-white shadow-[2px_2px_0_rgba(23,22,16,0.12)]",
        sizes[size],
        className,
      )}
      style={{ backgroundColor: app.accent }}
      aria-hidden
    >
      {app.mark}
    </span>
  );
}

const tagStyles: Record<EvidenceTag, string> = {
  tested: "border-ink bg-ink text-paper",
  sourced: "border-[#9dbb79] bg-[#e4f0d2] text-[#25461e]",
  reported: "border-[#d6b463] bg-[#f7e8b8] text-[#664a07]",
  inferred: "border-[#aeb8d9] bg-[#e5e9f7] text-[#2e3b6e]",
  unknown: "border-dashed border-ink/40 bg-transparent text-muted",
};

export function EvidenceTagPill({
  tag,
  className,
  withDescription = false,
}: {
  tag: EvidenceTag;
  className?: string;
  withDescription?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.11em]",
        tagStyles[tag],
        className,
      )}
      title={withDescription ? tagDescriptions[tag] : undefined}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full bg-current",
          tag === "unknown" && "opacity-50",
        )}
      />
      {tagLabels[tag]}
    </span>
  );
}

const tierStyles: Record<number, string> = {
  1: "bg-[#dcefcf] text-[#1c4d2d] border-[#8fb47c]",
  2: "bg-[#f4e7bb] text-[#664a07] border-[#d1b15f]",
  3: "bg-[#f7ddc8] text-[#7a3515] border-[#d69a6d]",
  4: "bg-[#f2cfcb] text-[#7c1f19] border-[#c9837b]",
};

export function TierPill({ tier, className }: { tier: number; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em]",
        tierStyles[tier] ?? tierStyles[2],
        className,
      )}
    >
      <span className="tabular">T{tier}</span>
      <span className="h-3 w-px bg-current/25" />
      {tierLabels[tier] ?? "Unknown"}
    </span>
  );
}

export function ManagedBadge({
  status,
  className,
}: {
  status: Guide["decision"]["managedAuth"]["status"];
  className?: string;
}) {
  const label =
    status === "available" ? "Managed auth available" : status === "unavailable" ? "Managed auth unavailable" : "Managed auth unknown";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-ink/20 bg-paper px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em]",
        className,
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          status === "available" ? "bg-[#2c7a4b]" : status === "unavailable" ? "bg-[#a92c22]" : "bg-muted",
        )}
      />
      {label}
    </span>
  );
}

const trustStyles: Record<SourceTrustAssessment["tier"], string> = {
  high: "border-[#8fb47c] bg-[#dcefcf] text-[#1c4d2d]",
  moderate: "border-[#d1b15f] bg-[#f4e7bb] text-[#664a07]",
  low: "border-[#d69a6d] bg-[#f7ddc8] text-[#7a3515]",
  "very-low": "border-[#c9837b] bg-[#f2cfcb] text-[#7c1f19]",
};

export function SourceTrustPill({
  trust,
  className,
}: {
  trust: SourceTrustAssessment;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em]",
        trustStyles[trust.tier],
        className,
      )}
      title={`${trust.summary} Score is a transparent heuristic about the source, not proof that a specific quote is true.`}
    >
      Trust <span className="tabular font-semibold">{trust.score}</span> · {trust.label}
    </span>
  );
}

export function SectionHead({
  kicker,
  title,
  id,
  aside,
}: {
  kicker: string;
  title: string;
  id?: string;
  aside?: React.ReactNode;
}) {
  return (
    <div id={id} className="scroll-mt-24 border-t border-ink/20 pt-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow text-muted">{kicker}</p>
          <h2 className="display mt-1 text-3xl leading-tight sm:text-4xl">{title}</h2>
        </div>
        {aside}
      </div>
    </div>
  );
}

export function StatusDot({ tone = "ink" }: { tone?: "ink" | "green" | "amber" | "red" }) {
  const colors = {
    ink: "bg-ink",
    green: "bg-[#2c7a4b]",
    amber: "bg-[#b07a10]",
    red: "bg-[#a92c22]",
  };
  return <span className={cn("inline-block h-2 w-2 rounded-full", colors[tone])} />;
}
