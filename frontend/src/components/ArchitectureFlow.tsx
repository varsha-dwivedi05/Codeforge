"use client";

import { motion } from "framer-motion";

const branches = [
  { id: "security", label: "security", y: 52, color: "var(--danger)", note: "CWE source-to-sink" },
  { id: "performance", label: "performance", y: 108, color: "var(--warning)", note: "N+1 & hot paths" },
  { id: "quality", label: "quality", y: 164, color: "var(--info)", note: "Complexity & dead code" },
  { id: "logic", label: "logic", y: 220, color: "var(--success)", note: "Intent & edge cases" },
  { id: "rules", label: "static-rules", y: 276, color: "var(--text-muted)", note: "Deterministic baseline" },
];

/**
 * Animated Git-branch & merge SVG visualizing the CodeForge review pipeline.
 * Uses CSS variables so both Pearl Light and Obsidian Dark render crisply.
 */
export function ArchitectureFlow() {
  return (
    <div className="surface-card p-4 sm:p-6 overflow-hidden select-none">
      <div className="flex items-center justify-between text-[11px] font-mono text-cf-subtle pb-4 mb-2 border-b border-cf-line">
        <span>graph: codeforge-review-pipeline</span>
        <span className="inline-flex items-center gap-1.5 text-cf-ok font-semibold">
          <span className="w-1.5 h-1.5 rounded-full bg-cf-ok animate-pulse" />
          live flow
        </span>
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 880 328"
          className="w-full min-w-[680px] h-auto"
          role="img"
          aria-label="CodeForge review pipeline styled as a Git branch and merge graph"
        >
          {branches.map((b, i) => (
            <g key={b.id}>
              <path
                d={`M 270 164 C 325 164, 325 ${b.y}, 375 ${b.y} L 545 ${b.y} C 595 ${b.y}, 595 164, 650 164`}
                fill="none"
                stroke="var(--border-color)"
                strokeWidth="2"
              />
              <path
                d={`M 270 164 C 325 164, 325 ${b.y}, 375 ${b.y} L 545 ${b.y} C 595 ${b.y}, 595 164, 650 164`}
                fill="none"
                stroke={b.color}
                strokeOpacity="0.72"
                strokeWidth="2.2"
                strokeDasharray="6 18"
                className="animate-dash-flow"
                style={{ animationDelay: `${i * 0.18}s` }}
              />
              <rect
                x="375"
                y={b.y - 19}
                width="170"
                height="38"
                rx="10"
                fill="var(--surface)"
                stroke="var(--border-color)"
                strokeWidth="1.25"
              />
              <circle cx="393" cy={b.y} r="4.5" fill={b.color} />
              <text
                x="406"
                y={b.y - 2}
                fill="var(--text-primary)"
                fontSize="11"
                fontWeight="700"
                fontFamily="var(--font-mono), monospace"
              >
                {b.label}
              </text>
              <text
                x="406"
                y={b.y + 11}
                fill="var(--text-muted)"
                fontSize="9.5"
                fontFamily="var(--font-mono), monospace"
              >
                {b.note}
              </text>
            </g>
          ))}

          <line
            x1="126"
            y1="164"
            x2="154"
            y2="164"
            stroke="var(--accent)"
            strokeWidth="2.5"
            strokeDasharray="5 5"
            className="animate-dash-flow"
          />
          <line
            x1="752"
            y1="164"
            x2="774"
            y2="164"
            stroke="var(--success)"
            strokeWidth="2.5"
            strokeDasharray="5 5"
            className="animate-dash-flow"
          />

          {/* Input */}
          <g>
            <rect x="14" y="132" width="112" height="64" rx="12" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.5" />
            <circle cx="30" cy="150" r="4" fill="var(--accent)" />
            <text x="40" y="153" fill="var(--accent)" fontSize="9.5" fontWeight="700" fontFamily="var(--font-mono), monospace">
              INPUT
            </text>
            <text x="26" y="172" fill="var(--text-primary)" fontSize="11.5" fontWeight="700">
              Code / PR Diff
            </text>
            <text x="26" y="186" fill="var(--text-muted)" fontSize="9.5" fontFamily="var(--font-mono), monospace">
              + context graph
            </text>
          </g>

          {/* Guard */}
          <g>
            <rect x="154" y="132" width="116" height="64" rx="12" fill="var(--surface)" stroke="var(--accent)" strokeOpacity="0.6" strokeWidth="1.5" />
            <circle cx="170" cy="150" r="4" fill="var(--warning)" />
            <text x="180" y="153" fill="var(--warning)" fontSize="9.5" fontWeight="700" fontFamily="var(--font-mono), monospace">
              GUARD
            </text>
            <text x="166" y="172" fill="var(--text-primary)" fontSize="11.5" fontWeight="700">
              Secret Shield
            </text>
            <text x="166" y="186" fill="var(--text-muted)" fontSize="9.5" fontFamily="var(--font-mono), monospace">
              mask + CWE-798
            </text>
          </g>

          {/* Critic */}
          <motion.g
            animate={{ opacity: [0.92, 1, 0.92] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
          >
            <rect x="650" y="128" width="102" height="72" rx="12" fill="var(--surface)" stroke="var(--accent)" strokeWidth="1.75" />
            <circle cx="666" cy="147" r="4" fill="var(--accent)" />
            <text x="676" y="150" fill="var(--accent)" fontSize="9.5" fontWeight="700" fontFamily="var(--font-mono), monospace">
              MERGE
            </text>
            <text x="662" y="169" fill="var(--text-primary)" fontSize="11.5" fontWeight="700">
              Critic
            </text>
            <text x="662" y="184" fill="var(--text-secondary)" fontSize="9.5" fontFamily="var(--font-mono), monospace">
              audit &amp; prune
            </text>
          </motion.g>

          {/* Report */}
          <g>
            <rect x="774" y="132" width="94" height="64" rx="12" fill="var(--bg-elevated)" stroke="var(--success)" strokeOpacity="0.7" strokeWidth="1.5" />
            <circle cx="790" cy="150" r="4" fill="var(--success)" />
            <text x="800" y="153" fill="var(--success)" fontSize="9.5" fontWeight="700" fontFamily="var(--font-mono), monospace">
              PASS
            </text>
            <text x="786" y="172" fill="var(--text-primary)" fontSize="11.5" fontWeight="700">
              Report
            </text>
            <text x="786" y="186" fill="var(--success-text)" fontSize="9.5" fontFamily="var(--font-mono), monospace">
              diff + score
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}
