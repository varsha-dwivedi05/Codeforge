"use client";

import Link from "next/link";
import { motion, useScroll, useSpring } from "framer-motion";
import {
  ArrowRight,
  Shield,
  Zap,
  ClipboardCheck,
  GitCompare,
  LockKeyhole,
  UserCheck,
  ShieldCheck,
  KeyRound,
  Activity,
  GitPullRequest,
  Layers,
  CheckCircle2,
  FlaskConical,
  FileCode2,
  Play,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CodeAnalysisAnimation } from "@/components/CodeAnalysisAnimation";
import { HowItWorksAnimation } from "@/components/HowItWorksAnimation";
import { ArchitectureFlow } from "@/components/ArchitectureFlow";
import { TiltCard } from "@/components/TiltCard";
import { useAuth } from "@/lib/store";

export default function HomePage() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <div className="min-h-screen bg-cf-canvas text-cf-ink overflow-x-hidden">
      <motion.div
        style={{ scaleX }}
        className="fixed top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-cf-accent to-cf-orchid origin-left z-[60]"
      />
      <Navbar />
      <HeroSection />
      <ReviewersSection />
      <HowItWorksSection />
      <PlatformSection />
      <TrustSection />
      <CTASection />
      <Footer />
    </div>
  );
}

function HeroSection() {
  const { isAuthenticated } = useAuth();
  const stripItems = [
    {
      icon: Layers,
      title: "Multi-Agent Analysis",
      desc: "Security · Performance · Quality · Logic",
      tint: "text-cf-accent bg-cf-accent/12",
    },
    {
      icon: ShieldCheck,
      title: "Critic Verification",
      desc: "Prunes weak & ungrounded findings",
      tint: "text-cf-ok bg-cf-ok/12",
    },
    {
      icon: GitPullRequest,
      title: "Repo & PR Diff Scans",
      desc: "Context-ranked GitHub review",
      tint: "text-cf-info bg-cf-info/12",
    },
    {
      icon: KeyRound,
      title: "Secret Shield",
      desc: "Credentials masked before analysis",
      tint: "text-cf-warn bg-cf-warn/12",
    },
  ];

  return (
    <section className="relative pt-28 pb-16 lg:pt-36 lg:pb-20 overflow-hidden bg-pearl-aurora">
      <div className="absolute inset-0 bg-subtle-dots pointer-events-none opacity-65" />

      <div className="relative z-10 max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Open editorial typography — no boxed diff card */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-5"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-cf-line bg-cf-surface/85 backdrop-blur-md text-xs font-semibold text-cf-accent shadow-[var(--shadow-card)] mb-6">
              <span className="w-2 h-2 rounded-full bg-cf-ok animate-pulse" />
              Multi-Agent Code Review
            </div>

            <h1 className="text-5xl sm:text-6xl lg:text-[3.75rem] font-extrabold tracking-[-0.035em] leading-[1.03] text-cf-ink mb-3">
              Code<span className="gradient-text">Forge</span>
            </h1>

            <p className="text-2xl sm:text-[1.85rem] font-bold tracking-[-0.025em] leading-[1.18] text-cf-ink mb-5">
              Review. Verify. Build <span className="gradient-text">Better.</span>
            </p>

            <p className="text-base text-cf-muted leading-relaxed mb-8 max-w-md">
              Submit code snippets, GitHub repositories, or pull request diffs. Four specialized reviewers analyze in parallel, then an independent{" "}
              <strong className="text-cf-ink font-semibold">Critic Verifier</strong> checks every finding before it reaches you.
            </p>

            <div className="flex flex-col sm:flex-row gap-3">
              {isAuthenticated ? (
                <>
                  <Link
                    href="/dashboard"
                    className="btn-primary text-sm inline-flex items-center gap-2 justify-center"
                  >
                    Open Workspace
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/projects/new"
                    className="btn-secondary text-sm inline-flex items-center gap-2 justify-center"
                  >
                    New Review
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/signup"
                    className="btn-primary text-sm inline-flex items-center gap-2 justify-center"
                  >
                    Start Reviewing
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <a
                    href="#how-it-works"
                    className="btn-secondary text-sm inline-flex items-center gap-2 justify-center"
                  >
                    <Play className="w-3.5 h-3.5 text-cf-accent" />
                    See How It Works
                  </a>
                </>
              )}
            </div>
          </motion.div>

          {/* Right column: Cursor-reactive 3D glassmorphic live engine showcase */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.14, duration: 0.55 }}
            className="lg:col-span-7"
          >
            <CodeAnalysisAnimation />
          </motion.div>
        </div>

        {/* Clean frosted capability strip — evergreen value, never stale eval numbers */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.28, duration: 0.5 }}
          className="mt-14 surface-card p-2 sm:p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1 sm:divide-x divide-cf-line/80"
        >
          {stripItems.map((item) => (
            <div key={item.title} className="flex items-center gap-3.5 px-4 py-3.5">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.tint}`}>
                <item.icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-cf-ink truncate">{item.title}</p>
                <p className="text-xs text-cf-muted truncate mt-0.5">{item.desc}</p>
              </div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function ReviewersSection() {
  const reviewers = [
    {
      name: "Security Reviewer",
      role: "CWE-mapped vulnerability detection",
      desc: "Traces untrusted input to SQL, shell, HTML, deserialization, SSRF, and path sinks, plus flags exposed secrets safely.",
      icon: Shield,
      tint: "text-cf-err bg-cf-err/12",
      tags: ["SQLi / XSS", "SSRF & RCE", "CWE-798"],
    },
    {
      name: "Performance Reviewer",
      role: "Database & hot-path bottlenecks",
      desc: "Spots N+1 query loops, repeated expensive allocations, quadratic scans, and unbounded fetches before traffic hits them.",
      icon: Zap,
      tint: "text-cf-warn bg-cf-warn/12",
      tags: ["N+1 queries", "Complexity", "Hot loops"],
    },
    {
      name: "Quality Reviewer",
      role: "Maintainability & safe defaults",
      desc: "Surfaces brittle exception handling, duplicated logic, unclear abstractions, and dead branches that slow down teams.",
      icon: ClipboardCheck,
      tint: "text-cf-info bg-cf-info/12",
      tags: ["Clean code", "Error paths", "Readability"],
    },
    {
      name: "Logic Reviewer",
      role: "Intent vs. implementation check",
      desc: "Compares stated goals or PR descriptions against the actual code to catch off-by-one bugs, missed guards, and inverted branches.",
      icon: GitCompare,
      tint: "text-cf-ok bg-cf-ok/12",
      tags: ["PR intent", "Edge cases", "Guards"],
    },
  ];

  return (
    <section id="reviewers" className="py-24 border-t border-cf-line">
      <div className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-[0.14em] text-cf-accent font-semibold mb-3">
              Specialist Reviewers
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-cf-ink">
              Four narrow perspectives beat one noisy pass.
            </h2>
          </div>
          <p className="text-sm text-cf-muted max-w-md leading-relaxed">
            Each specialist runs independently alongside deterministic static rules. Findings are deduplicated, then audited by the{" "}
            <strong className="text-cf-ink font-semibold">Critic Verifier</strong>.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {reviewers.map((item, idx) => (
            <motion.div
              key={item.name}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: idx * 0.06 }}
              className="h-full"
            >
              <TiltCard className="surface-card p-6">
                <div className="flex flex-col justify-between h-full">
                  <div>
                    <div className={`w-11 h-11 rounded-2xl flex items-center justify-center mb-5 ${item.tint}`}>
                      <item.icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-cf-ink mb-1">{item.name}</h3>
                    <p className="text-xs font-mono text-cf-subtle mb-3">{item.role}</p>
                    <p className="text-sm text-cf-muted leading-relaxed">{item.desc}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-5 pt-4 border-t border-cf-line">
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-cf-elevated text-cf-muted border border-cf-line"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </TiltCard>
            </motion.div>
          ))}
        </div>

        {/* Dedicated Critic Verifier callout */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          className="mt-6"
        >
          <TiltCard maxTilt={2.5} className="surface-card p-6 sm:p-7 border-cf-accent/30">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-cf-accent/12 text-cf-accent flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-cf-ink">
                    Independent Critic Verifier — the second opinion built in
                  </h3>
                  <p className="text-sm text-cf-muted mt-1 max-w-2xl leading-relaxed">
                    Before any report is saved, the Critic checks each candidate issue against the actual code context, marks it{" "}
                    <span className="font-mono text-cf-ok font-semibold">verified</span>,{" "}
                    <span className="font-mono text-cf-warn font-semibold">uncertain</span>, or{" "}
                    <span className="font-mono text-cf-err font-semibold">dismissed</span>, and attaches a one-line rationale.
                  </p>
                </div>
              </div>
              <Link href="/trust" className="btn-secondary text-xs py-2.5 px-4 shrink-0 inline-flex items-center gap-1.5">
                Read Methodology
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </TiltCard>
        </motion.div>
      </div>
    </section>
  );
}

function HowItWorksSection() {
  const stages = [
    {
      num: "01",
      title: "Redact secrets & build context",
      desc: "CodeForge masks API keys and tokens before analysis, then ranks supporting repository files by import and symbol overlap.",
    },
    {
      num: "02",
      title: "Run specialists + static rules in parallel",
      desc: "Four focused agents and deterministic rules run concurrently with strict schema validation and JSON repair fallbacks.",
    },
    {
      num: "03",
      title: "Deduplicate, verify, and check fix syntax",
      desc: "Duplicates collapse by CWE and line number, the Critic filters false positives, and Python fixes are syntax-checked with AST parsing.",
    },
  ];

  return (
    <section id="how-it-works" className="py-24 border-t border-cf-line bg-cf-surface/35">
      <div className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5">
            <p className="text-xs font-mono uppercase tracking-[0.14em] text-cf-accent font-semibold mb-3">
              How It Works
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-cf-ink mb-4">
              Engineered like a real review pipeline.
            </h2>
            <p className="text-sm text-cf-muted leading-relaxed mb-8">
              Every finding must point to real evidence lines in your code before it passes into the final report.
            </p>

            <div className="space-y-4">
              {stages.map((s) => (
                <div
                  key={s.num}
                  className="surface-card p-4 flex gap-4 items-start"
                >
                  <span className="font-mono text-xs font-bold text-cf-accent bg-cf-accent/12 px-2.5 py-1 rounded-lg shrink-0">
                    {s.num}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-cf-ink">{s.title}</h3>
                    <p className="text-xs text-cf-muted leading-relaxed mt-1">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <HowItWorksAnimation />
          </div>
        </div>

        {/* Animated Git-branch architecture flow */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          className="mt-14"
        >
          <div className="text-center max-w-xl mx-auto mb-6">
            <p className="text-xs font-mono uppercase tracking-[0.14em] text-cf-accent font-semibold mb-2">
              System Architecture
            </p>
            <h3 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-cf-ink">
              Fan out across specialists. Merge through verification.
            </h3>
          </div>
          <ArchitectureFlow />
        </motion.div>
      </div>
    </section>
  );
}

function PlatformSection() {
  const railChips = [
    "FastAPI",
    "Next.js",
    "SQLAlchemy",
    "SSE Streaming",
    "unidiff PR Parser",
    "Pydantic Schemas",
    "ast.parse Verification",
    "Secret Redaction",
    "Offline Eval Suite",
    "Docker Compose",
  ];

  const items = [
    {
      icon: GitPullRequest,
      title: "GitHub Repo & PR Diff Reviews",
      desc: "Paste any public repo or pull request URL. PR mode extracts changed hunks and uses the PR description as logic intent.",
    },
    {
      icon: KeyRound,
      title: "Pre-Analysis Secret Redaction",
      desc: "Detected tokens are scrubbed before leaving your backend and reported safely as redacted CWE-798 findings.",
    },
    {
      icon: FileCode2,
      title: "Syntax-Verified Diff Fixes",
      desc: "Every finding displays a unified before/after diff with line numbers. Python fixes are checked via ast.parse automatically.",
    },
    {
      icon: Activity,
      title: "Live Streaming & Workspace Insights",
      desc: "Track each agent step over Server-Sent Events, browse project health trends, and inspect engine telemetry inside /insights.",
    },
    {
      icon: LockKeyhole,
      title: "Prompt-Injection Guardrails",
      desc: "Submitted code is isolated inside untrusted delimiters so malicious comments and docstrings cannot override reviewer instructions.",
    },
    {
      icon: FlaskConical,
      title: "Repeatable Evaluation Harness",
      desc: "Built-in offline and live regression suites test real bugs, clean false-positive traps, and jailbreak attempts on every iteration.",
    },
  ];

  return (
    <section id="platform" className="py-24 border-t border-cf-line">
      <div className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-12">
        <div className="max-w-2xl mb-8">
          <p className="text-xs font-mono uppercase tracking-[0.14em] text-cf-accent font-semibold mb-3">
            Engineering Highlights
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-cf-ink">
            Built to be inspected, not just demoed.
          </h2>
        </div>

        {/* Calm static stack chips */}
        <div className="mb-10 flex flex-wrap items-center gap-2">
          {railChips.map((chip) => (
            <span
              key={chip}
              className="px-3.5 py-1.5 rounded-full border border-cf-line bg-cf-surface/90 text-xs font-mono text-cf-muted whitespace-nowrap shadow-sm"
            >
              {chip}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item, idx) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: idx * 0.05 }}
              whileHover={{ y: -3 }}
              className="surface-card p-6"
            >
              <div className="w-10 h-10 rounded-xl bg-cf-accent/12 text-cf-accent flex items-center justify-center mb-4">
                <item.icon className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-cf-ink mb-2">{item.title}</h3>
              <p className="text-xs text-cf-muted leading-relaxed">{item.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function TrustSection() {
  const pillars = [
    {
      icon: LockKeyhole,
      title: "Secret-Safe Processing",
      desc: "Hardcoded keys and tokens are replaced with redaction placeholders prior to external analysis.",
    },
    {
      icon: UserCheck,
      title: "Human Stays in Control",
      desc: "CodeForge never auto-commits or modifies your repository. Every fix is a reviewable diff suggestion.",
    },
    {
      icon: CheckCircle2,
      title: "Honest Limitations",
      desc: "Automated review finds high-signal patterns faster — it complements, never replaces, human security audits.",
    },
  ];

  return (
    <section className="py-20 border-t border-cf-line bg-cf-surface/35">
      <div className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {pillars.map((p) => (
            <div key={p.title} className="surface-card p-6 flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-cf-ok/12 text-cf-ok flex items-center justify-center shrink-0">
                <p.icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-cf-ink">{p.title}</h3>
                <p className="text-xs text-cf-muted leading-relaxed mt-1">{p.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CTASection() {
  const { isAuthenticated } = useAuth();
  return (
    <section className="py-24 border-t border-cf-line bg-pearl-aurora">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="surface-card p-10 sm:p-14"
        >
          <p className="text-xs font-mono uppercase tracking-[0.14em] text-cf-accent font-semibold mb-3">
            Ready to review?
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-cf-ink mb-4">
            Ship cleaner code with fewer false alarms.
          </h2>
          <p className="text-sm text-cf-muted max-w-lg mx-auto leading-relaxed mb-8">
            Paste a snippet, upload a project file, or drop in a public GitHub pull request to watch CodeForge analyze and verify it live.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            {isAuthenticated ? (
              <>
                <Link href="/dashboard" className="btn-primary text-sm inline-flex items-center gap-2 justify-center">
                  Open Workspace
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link href="/projects/new" className="btn-secondary text-sm text-center">
                  Start New Review
                </Link>
              </>
            ) : (
              <>
                <Link href="/signup" className="btn-primary text-sm inline-flex items-center gap-2 justify-center">
                  Create free account
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link href="/login" className="btn-secondary text-sm text-center">
                  Sign in to workspace
                </Link>
              </>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
