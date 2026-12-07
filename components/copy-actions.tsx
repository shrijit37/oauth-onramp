"use client";

import { useState } from "react";
import { Check, Copy, Link2 } from "lucide-react";

function Button({
  label,
  icon,
  onClick,
  copied,
}: {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  copied: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-full border border-ink/25 bg-paper px-3.5 py-2 text-xs font-medium transition-colors hover:border-ink hover:bg-paper-2"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-[#2c7a4b]" /> : icon}
      {copied ? "Copied" : label}
    </button>
  );
}

export function CopyActions({
  markdown,
  shareUrl,
  compact = false,
}: {
  markdown: string;
  shareUrl?: string;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState<"markdown" | "link" | null>(null);

  async function copy(text: string, kind: "markdown" | "link") {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopied(kind);
    window.setTimeout(() => setCopied(null), 1800);
  }

  async function share() {
    const url = shareUrl ?? window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: "OAuth Onramp guide", url });
        return;
      } catch {
        // fall through to clipboard
      }
    }
    void copy(url, "link");
  }

  return (
    <div className={compact ? "flex flex-wrap items-center gap-2" : "flex flex-wrap items-center gap-2"}>
      <Button
        label="Copy as Markdown"
        icon={<Copy className="h-3.5 w-3.5" />}
        onClick={() => void copy(markdown, "markdown")}
        copied={copied === "markdown"}
      />
      <Button
        label="Share guide"
        icon={<Link2 className="h-3.5 w-3.5" />}
        onClick={() => void share()}
        copied={copied === "link"}
      />
      <button
        type="button"
        onClick={() => {
          const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
          const url = URL.createObjectURL(blob);
          const anchor = document.createElement("a");
          anchor.href = url;
          anchor.download = "oauth-guide.md";
          anchor.click();
          URL.revokeObjectURL(url);
        }}
        className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs text-muted underline decoration-ink/25 underline-offset-4 transition-colors hover:text-ink"
      >
        Download .md
      </button>
    </div>
  );
}
