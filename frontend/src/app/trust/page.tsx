"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  KeyRound,
  FolderSearch,
  Layers,
  GitMerge,
  ShieldCheck,
  FileCode2,
  FlaskConical,
  UserCheck,
  AlertTriangle,
  Database,
  LockKeyhole,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ArchitectureFlow } from "@/components/ArchitectureFlow";
import { useAuth } from "@/lib/store";

const pipelineSteps = [
  {
    step: "01",
    icon: KeyRound,
    title: "Secret Shield (Pre-Analysis)",
    desc: "Regex patterns detect API keys, tokens, and credentials before code leaves the backend. Matched values are masked with [REDACTED:<type>] placeholders and reported safely as CWE-798 findings without exposing the secret itself.",
    tint: "text-cf-warn bg-cf-warn/12",
  },
  {
    step: "02",
    icon: FolderSearch,
    title: "Context Ranking & PR Diff Parsing",
    desc: "For GitHub repositories, supporting files are ranked by import and symbol overlap (prioritizing source files over tests, examples, and docs). For pull request URLs, changed hunks are extracted directly from the unified diff and the PR description is passed as logic intent.",
    tint: "text-cf-info bg-cf-info/12",
  },
  {
    step: "03",
    icon: Layers,
    title: "4 Parallel Specialists + Static Rules",
    desc: "Security, Performance, Quality, and Logic agents run concurrently alongside deterministic baseline rules. Submitted code is wrapped inside untrusted delimiters to resist prompt-injection attempts, and outputs pass strict schema validation with one-shot JSON repair fallback.",
    tint: "text-cf-accent bg-cf-accent/12",
  },
  {
    step: "04",
    icon: GitMerge,
    title: "Evidence Grounding & Deduplication",
    desc: "Candidate findings must reference evidence lines that actually exist in the reviewed code (secret scanner and static rules are handled separately). Duplicates are merged by (CWE, line) or (normalized title, line), boosting confidence when multiple reviewers agree.",
    tint: "text-cf-orchid bg-cf-orchid/12",
  },
  {
    step: "05",
    icon: ShieldCheck,
    title: "Adversarial Critic Verifier",
    desc: "A separate second-pass Critic reviews candidate findings against the surrounding code to prune false positives — marking each issue verified, uncertain, or dismissed with a concise rationale.",
    tint: "text-cf-ok bg-cf-ok/12",
  },
  {
    step: "06",
    icon: FileCode2,
    title: "Syntax Check & Report Export",
    desc: "Python suggested fixes are parsed with ast.parse and tagged when syntactically valid. Reports render as unified before/after diffs with line gutters and export cleanly to JSON or HTML-escaped printable PDF.",
    tint: "text-cf-accent bg-cf-accent/12",
  },
];

const trustFacts = [
  {
    icon: Database,
    title: "Transparent Storage",
    desc: "Submitted code, findings, and scores are stored in your workspace database so you can view history, compare reviews, and re-run analysis. You can delete any review anytime.",
  },
  {
    icon: LockKeyhole,
    title: "Workspace Isolation",
    desc: "Protected routes require JWT authentication, passwords use bcrypt hashing, and project/review queries enforce ownership and membership checks.",
  },
  {
    icon: UserCheck,
    title: "Read-Only & Human-Led",
    desc: "GitHub integration only reads public repositories and PR diffs. CodeForge never commits code, pushes branches, or applies patches automatically.",
  },
  {
    icon: FlaskConical,
    title: "Repeatable Evaluation Harness",
    desc: "The repository includes an automated test suite and a 30-case evaluation harness covering real bugs, clean false-positive traps, and prompt-injection tests.",
  },
];

const honestLimits = [
  "Automated review detects known vulnerability and quality patterns — it cannot prove code is completely secure.",
  "Even with Critic verification, false positives and missed bugs (false negatives) are possible.",
  "Secret redaction catches common token patterns, not every custom credential format. Never paste real production secrets.",
  "Repository scans fetch a prioritized subset of files rather than running whole-program compilation or runtime fuzzing.",
  "ast.parse confirms Python syntax validity, not semantic correctness or security equivalence. Always review and test patches.",
];

export default function TrustPage() {
  const { isAuthenticated } = useAuth();
  return (
    <div className="min-h-screen bg-cf-canvas text-cf-ink overflow-x-hidden">
      <Navbar />

      <section className="pt-32 pb-14 px-4 sm:px-8 lg:px-12 bg-pearl-aurora">
        <div className="max-w-[1520px] mx-auto">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-cf-accent hover:opacity-80 transition-opacity mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="max-w-3xl"
          >
            <p className="text-xs font-mono uppercase tracking-[0.14em] text-cf-accent font-semibold mb-3">
              Methodology &amp; Trust
            </p>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-[-0.03em] leading-[1.1] mb-4">
              How CodeForge reviews code —{" "}
              <span className="gradient-text">and where it stops.</span>
            </h1>
            <p className="text-base text-cf-muted leading-relaxed">
              An honest engineering breakdown of the exact stages, safeguards, storage behavior, and known limitations behind every review report.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-16 px-4 sm:px-8 lg:px-12 border-t border-cf-line">
        <div className="max-w-[1520px] mx-auto">
          <div className="mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em]">
              Six-Stage Review Pipeline
            </h2>
            <p className="text-sm text-cf-muted mt-1">
              Every snippet, file upload, repository scan, and PR diff follows the same verification flow.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-12">
            {pipelineSteps.map((s, idx) => (
              <motion.div
                key={s.step}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: idx * 0.04 }}
                className="surface-card p-6"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.tint}`}>
                    <s.icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-mono font-bold text-cf-subtle">STAGE {s.step}</span>
                </div>
                <h3 className="text-base font-bold text-cf-ink mb-2">{s.title}</h3>
                <p className="text-xs text-cf-muted leading-relaxed">{s.desc}</p>
              </motion.div>
            ))}
          </div>

          <ArchitectureFlow />
        </div>
      </section>

      <section className="py-16 px-4 sm:px-8 lg:px-12 border-t border-cf-line bg-cf-surface/35">
        <div className="max-w-[1520px] mx-auto">
          <div className="mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em]">
              Trust &amp; Data Practices
            </h2>
            <p className="text-sm text-cf-muted mt-1">
              What actually happens to your account and code — no marketing fluff.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {trustFacts.map((fact) => (
              <div key={fact.title} className="surface-card p-6 flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-cf-ok/12 text-cf-ok flex items-center justify-center shrink-0">
                  <fact.icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-cf-ink mb-1">{fact.title}</h3>
                  <p className="text-xs text-cf-muted leading-relaxed">{fact.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 px-4 sm:px-8 lg:px-12 border-t border-cf-line">
        <div className="max-w-[1520px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cf-warn/12 text-cf-warn text-xs font-semibold mb-4">
              <AlertTriangle className="w-3.5 h-3.5" />
              Known Limitations
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] mb-3">
              Clear boundaries matter more than hype.
            </h2>
            <p className="text-sm text-cf-muted leading-relaxed mb-6">
              See our <Link href="/privacy" className="text-cf-accent hover:underline">Privacy Policy</Link> and{" "}
              <Link href="/terms" className="text-cf-accent hover:underline">Terms of Service</Link> for how external AI processors and submitted code are handled.
            </p>
            <Link
              href={isAuthenticated ? "/projects/new" : "/signup"}
              className="btn-primary text-sm inline-flex items-center gap-2"
            >
              Try a Review
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="lg:col-span-7 surface-card p-6 sm:p-7 space-y-3.5">
            {honestLimits.map((item, i) => (
              <div
                key={i}
                className="flex items-start gap-3 pb-3.5 border-b border-cf-line last:border-b-0 last:pb-0"
              >
                <span className="font-mono text-xs font-bold text-cf-warn mt-0.5 shrink-0">
                  0{i + 1}
                </span>
                <p className="text-sm text-cf-muted leading-relaxed">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
