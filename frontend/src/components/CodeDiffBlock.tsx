"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";
import toast from "react-hot-toast";
import { highlightCode } from "@/components/SyntaxHighlight";

interface CodeDiffBlockProps {
  before?: string;
  after?: string;
  startLine?: number;
  syntaxVerified?: boolean;
}

/**
 * Unified code-review diff block (- evidence / + suggested fix) with line gutter & copy action.
 * Adapts natively to Pearl Light and Obsidian Dark themes.
 */
export function CodeDiffBlock({
  before,
  after,
  startLine,
  syntaxVerified,
}: CodeDiffBlockProps) {
  const [copied, setCopied] = useState(false);

  const beforeLines = before ? before.replace(/\r\n/g, "\n").split("\n") : [];
  const afterLines = after ? after.replace(/\r\n/g, "\n").split("\n") : [];

  const handleCopy = () => {
    if (!after) return;
    navigator.clipboard.writeText(after);
    setCopied(true);
    toast.success("Suggested fix copied");
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="mt-3 rounded-xl border border-cf-line bg-cf-inset overflow-hidden">
      <div className="flex items-center justify-between px-3 py-1.5 bg-cf-elevated/70 border-b border-cf-line">
        <div className="flex items-center gap-2 text-[10px] font-mono text-cf-muted">
          <span>@@ {startLine ? `line ${startLine}` : "diff"} @@</span>
          {syntaxVerified && (
            <span className="px-2 py-0.5 rounded-full bg-cf-ok/15 text-cf-ok border border-cf-ok/25 font-medium">
              syntax verified
            </span>
          )}
        </div>
        {after && (
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1 text-[11px] font-mono text-cf-muted hover:text-cf-ink transition-colors active:scale-95"
          >
            {copied ? <Check className="w-3 h-3 text-cf-ok" /> : <Copy className="w-3 h-3" />}
            {copied ? "copied" : "copy fix"}
          </button>
        )}
      </div>

      <div className="font-mono text-[12px] leading-6 overflow-x-auto py-1">
        {beforeLines.map((line, idx) => (
          <div
            key={`b-${idx}`}
            className="flex bg-cf-err/[0.09] hover:bg-cf-err/[0.14] transition-colors px-3 min-w-max"
          >
            <span className="w-7 text-right pr-2.5 text-cf-err/70 select-none shrink-0">
              {startLine ? startLine + idx : ""}
            </span>
            <span className="w-4 text-cf-err font-bold select-none shrink-0">-</span>
            <span style={{ color: "var(--danger-text)" }} className="whitespace-pre">
              {line}
            </span>
          </div>
        ))}
        {afterLines.map((line, idx) => (
          <div
            key={`a-${idx}`}
            className="flex bg-cf-ok/[0.09] hover:bg-cf-ok/[0.14] transition-colors px-3 min-w-max"
          >
            <span className="w-7 text-right pr-2.5 text-cf-ok/70 select-none shrink-0">
              {startLine ? startLine + idx : ""}
            </span>
            <span className="w-4 text-cf-ok font-bold select-none shrink-0">+</span>
            <span className="whitespace-pre">{highlightCode(line)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
