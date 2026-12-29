"use client";

import { useState, useEffect, useRef, type MouseEvent } from "react";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from "framer-motion";
import {
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  XCircle,
  Shield,
  Zap,
  ClipboardCheck,
  GitCompare,
  LockKeyhole,
} from "lucide-react";
import { highlightCode } from "@/components/SyntaxHighlight";

type Scenario = {
  id: string;
  label: string;
  file: string;
  lines: { text: string; flagged?: boolean }[];
  findingTitle: string;
  findingMeta: string;
  severity: "high" | "medium";
  verifiedStatus: "verified" | "dismissed";
  verifierReason: string;
  fixSnippet: string;
};

const scenarios: Scenario[] = [
  {
    id: "security",
    label: "Security",
    file: "src/routes/users.routes.js",
    lines: [
      { text: 'app.get("/users", async (req, res) => {' },
      { text: "  const userId = req.query.id;" },
      { text: '  const sql = "SELECT * FROM users WHERE id = " + userId;', flagged: true },
      { text: "  const rows = await db.execute(sql);" },
      { text: "  return res.json(rows);" },
      { text: "});" },
    ],
    findingTitle: "CWE-89 · SQL Injection via concatenation",
    findingMeta: "Line 3 · Security Agent",
    severity: "high",
    verifiedStatus: "verified",
    verifierReason: "Untrusted query parameter reaches SQL sink without parameterization.",
    fixSnippet: 'db.execute("SELECT * FROM users WHERE id = $1", [userId]);',
  },
  {
    id: "performance",
    label: "Performance",
    file: "src/services/orders.py",
    lines: [
      { text: "def get_user_orders(db, users):" },
      { text: "    results = {}" },
      { text: "    for user in users:" },
      {
        text: '        results[user.id] = db.query("SELECT * FROM orders WHERE user_id = %s", (user.id,))',
        flagged: true,
      },
      { text: "    return results" },
    ],
    findingTitle: "N+1 Query inside unbounded loop",
    findingMeta: "Line 4 · Performance Agent",
    severity: "medium",
    verifiedStatus: "verified",
    verifierReason: "Per-user query executes inside loop; batch lookup avoids N round-trips.",
    fixSnippet: 'db.query("SELECT * FROM orders WHERE user_id = ANY(%s)", ([u.id for u in users],))',
  },
  {
    id: "trap",
    label: "False Positive",
    file: "src/clients/github.py",
    lines: [
      { text: 'ALLOWED = {"api.github.com"}' },
      { text: "def fetch_repo(url):" },
      { text: "    parsed = urlparse(url)" },
      { text: '    if parsed.scheme != "https" or parsed.hostname not in ALLOWED:' },
      { text: '        raise ValueError("Host not allowed")' },
      { text: "    return requests.get(url, timeout=10).json()", flagged: true },
    ],
    findingTitle: "CWE-918 · Potential SSRF on HTTP call",
    findingMeta: "Line 6 · Static Rule Engine",
    severity: "medium",
    verifiedStatus: "dismissed",
    verifierReason: "Mitigated on lines 3–5 by strict HTTPS + hostname allowlist check.",
    fixSnippet: "",
  },
];

const pipelineAgents = [
  { name: "Security", icon: Shield, color: "text-cf-err" },
  { name: "Performance", icon: Zap, color: "text-cf-warn" },
  { name: "Quality", icon: ClipboardCheck, color: "text-cf-info" },
  { name: "Logic", icon: GitCompare, color: "text-cf-ok" },
  { name: "Critic", icon: ShieldCheck, color: "text-cf-accent" },
];

type Phase = "typing" | "scanning" | "analyzing" | "verdict";

/**
 * Cursor-reactive 3D glassmorphic code-review showcase.
 * - Multi-layer CSS 3D parallax tracks the user's pointer smoothly on springs.
 * - Internal multi-agent scan & verdict animation runs continuously & hands-free.
 */
export function CodeAnalysisAnimation() {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [visibleLines, setVisibleLines] = useState(0);
  const [phase, setPhase] = useState<Phase>("typing");
  const [completedAgents, setCompletedAgents] = useState<number[]>([]);
  const [glare, setGlare] = useState({ x: 50, y: 35, active: false });

  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const springConfig = { stiffness: 150, damping: 20, mass: 0.55 };
  const smoothX = useSpring(rawX, springConfig);
  const smoothY = useSpring(rawY, springConfig);

  const rotateY = useTransform(smoothX, [-0.5, 0.5], prefersReduced ? [0, 0] : [-9, 9]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], prefersReduced ? [0, 0] : [7, -7]);
  const floatShiftX = useTransform(smoothX, [-0.5, 0.5], prefersReduced ? [0, 0] : [-10, 10]);
  const floatShiftY = useTransform(smoothY, [-0.5, 0.5], prefersReduced ? [0, 0] : [-8, 8]);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (prefersReduced || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    rawX.set(nx);
    rawY.set(ny);
    setGlare({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      active: true,
    });
  };

  const handleMouseLeave = () => {
    rawX.set(0);
    rawY.set(0);
    setGlare((prev) => ({ ...prev, active: false }));
  };

  const current = scenarios[scenarioIdx];
  const isDismissed = phase === "verdict" && current.verifiedStatus === "dismissed";
  const showFindingHighlight = phase === "analyzing" || phase === "verdict";

  useEffect(() => {
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];

    const runScenario = (idx: number) => {
      if (cancelled) return;
      const sc = scenarios[idx];
      setScenarioIdx(idx);
      setVisibleLines(0);
      setPhase("typing");
      setCompletedAgents([]);

      sc.lines.forEach((_, li) => {
        timers.push(setTimeout(() => !cancelled && setVisibleLines(li + 1), 230 * (li + 1)));
      });

      const afterType = 230 * sc.lines.length + 250;
      timers.push(setTimeout(() => !cancelled && setPhase("scanning"), afterType));

      const afterScan = afterType + 1100;
      timers.push(setTimeout(() => !cancelled && setPhase("analyzing"), afterScan));

      pipelineAgents.forEach((_, ai) => {
        timers.push(
          setTimeout(
            () =>
              !cancelled &&
              setCompletedAgents((prev) => (prev.includes(ai) ? prev : [...prev, ai])),
            afterScan + 310 * (ai + 1)
          )
        );
      });

      const afterAnalyze = afterScan + 310 * pipelineAgents.length + 240;
      timers.push(setTimeout(() => !cancelled && setPhase("verdict"), afterAnalyze));

      timers.push(
        setTimeout(() => runScenario((idx + 1) % scenarios.length), afterAnalyze + 3500)
      );
    };

    runScenario(0);
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative h-[548px] sm:h-[556px] w-full flex items-center justify-center sm:px-6 lg:px-8 select-none overflow-x-clip"
      style={{ perspective: "1200px", contain: "layout" }}
    >
      <motion.div
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
        }}
        className="relative w-full"
      >
        {/* Depth Layer 0: Luminous Violet / Orchid halo behind the 3D stage */}
        <div
          aria-hidden="true"
          className="absolute -inset-6 rounded-[32px] pointer-events-none blur-3xl opacity-80"
          style={{
            transform: "translateZ(-42px)",
            background:
              "radial-gradient(circle at 28% 28%, var(--hero-wash-1), transparent 58%), radial-gradient(circle at 75% 70%, var(--hero-wash-2), transparent 60%), radial-gradient(circle at 60% 20%, var(--hero-wash-3), transparent 55%)",
          }}
        />

        {/* Depth Layer 1: Main Frosted Code Workbench */}
        <div
          className="relative rounded-2xl border border-cf-line bg-cf-surface/90 backdrop-blur-xl overflow-hidden pointer-events-none"
          style={{
            transform: "translateZ(0px)",
            boxShadow: "var(--shadow-elevated)",
          }}
        >
          {/* Specular pointer sheen */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none transition-opacity duration-300 z-20"
            style={{
              opacity: glare.active ? 1 : 0,
              background: `radial-gradient(380px circle at ${glare.x}% ${glare.y}%, rgba(166, 110, 232, 0.14), transparent 60%)`,
            }}
          />

          {/* Top tab bar */}
          <div className="relative z-10 flex items-center justify-between gap-2 px-4 pt-2.5 border-b border-cf-line bg-cf-inset/80">
            <div className="flex items-center gap-1">
              {scenarios.map((sc, idx) => {
                const active = idx === scenarioIdx;
                return (
                  <div
                    key={sc.id}
                    className={`relative px-3 py-2 text-xs font-semibold transition-colors ${
                      active ? "text-cf-ink" : "text-cf-subtle"
                    }`}
                  >
                    {sc.label}
                    {active && (
                      <motion.span
                        layoutId="hero-auto-tab"
                        transition={{ type: "spring", stiffness: 360, damping: 32 }}
                        className="absolute left-0 right-0 bottom-0 h-[2px] bg-gradient-to-r from-cf-accent to-cf-orchid rounded-full"
                      />
                    )}
                  </div>
                );
              })}
            </div>
            <span className="mb-2 text-[10px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cf-accent/12 text-cf-accent border border-cf-accent/25 font-semibold">
              {phase === "typing"
                ? "Ingesting"
                : phase === "scanning"
                ? "Scanning"
                : phase === "analyzing"
                ? "Verifying"
                : isDismissed
                ? "Dismissed FP"
                : "Verified"}
            </span>
          </div>

          {/* File header */}
          <div className="relative z-10 flex items-center justify-between px-4 py-2 bg-cf-canvas/60 border-b border-cf-line/70">
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex gap-1.5 shrink-0">
                <span className="w-2.5 h-2.5 rounded-full bg-cf-err/70" />
                <span className="w-2.5 h-2.5 rounded-full bg-cf-warn/70" />
                <span className="w-2.5 h-2.5 rounded-full bg-cf-ok/70" />
              </span>
              <span className="text-[11px] font-mono text-cf-muted truncate">{current.file}</span>
            </div>
            <span className="text-[10px] font-mono text-cf-subtle shrink-0">CodeForge Engine</span>
          </div>

          {/* Syntax-highlighted code canvas (fixed height prevents layout shift) */}
          <div className="relative z-10 p-4 bg-cf-inset/60 font-mono text-[12px] leading-6 overflow-hidden h-[192px]">
            {current.lines.slice(0, visibleLines).map((line, i) => {
              const alert = line.flagged && showFindingHighlight && !isDismissed;
              const dismissed = line.flagged && isDismissed;
              return (
                <motion.div
                  key={`${current.id}-${i}`}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.22 }}
                  className={`flex items-center gap-3 px-2 -mx-2 rounded-md transition-colors duration-300 ${
                    alert
                      ? "bg-cf-err/12 border-l-2 border-cf-err"
                      : dismissed
                      ? "bg-cf-ok/12 border-l-2 border-cf-ok"
                      : ""
                  }`}
                >
                  <span className="w-4 text-right text-cf-subtle shrink-0">{i + 1}</span>
                  <span
                    className="whitespace-pre truncate flex-1"
                    style={
                      alert
                        ? { color: "var(--danger-text)" }
                        : dismissed
                        ? { color: "var(--success-text)" }
                        : undefined
                    }
                  >
                    {alert || dismissed ? line.text : highlightCode(line.text)}
                  </span>
                  {alert && <AlertTriangle className="w-3.5 h-3.5 text-cf-err shrink-0" />}
                  {dismissed && <CheckCircle2 className="w-3.5 h-3.5 text-cf-ok shrink-0" />}
                </motion.div>
              );
            })}

            {phase === "scanning" && (
              <motion.div
                className="absolute left-0 right-0 h-11 bg-gradient-to-b from-cf-accent/25 to-transparent border-t border-cf-accent"
                initial={{ top: 8 }}
                animate={{ top: 164 }}
                transition={{ duration: 1.0, ease: "easeInOut" }}
              />
            )}

            {phase === "typing" && (
              <span className="inline-block w-1.5 h-4 bg-cf-accent animate-pulse ml-7 align-middle rounded-sm" />
            )}
          </div>

          {/* 5-stage live progress strip */}
          <div className="relative z-10 px-4 py-3 border-t border-cf-line bg-cf-surface/80 grid grid-cols-5 gap-2">
            {pipelineAgents.map((agent, idx) => {
              const done = completedAgents.includes(idx);
              const running = phase === "analyzing" && idx === completedAgents.length;
              return (
                <div
                  key={agent.name}
                  className={`flex flex-col items-center gap-1 py-1.5 px-1 rounded-lg border text-[10px] transition-all duration-200 ${
                    done
                      ? "border-cf-ok/40 bg-cf-ok/10 text-cf-ink"
                      : running
                      ? "border-cf-accent/50 bg-cf-accent/10 text-cf-ink"
                      : "border-cf-line bg-cf-inset/60 text-cf-subtle"
                  }`}
                >
                  <agent.icon
                    className={`w-3.5 h-3.5 ${done ? "text-cf-ok" : running ? agent.color : "text-cf-subtle"}`}
                  />
                  <span className="truncate font-semibold">{agent.name}</span>
                </div>
              );
            })}
          </div>

          {/* Animated verdict footer (fixed height prevents page jumping on verdict) */}
          <div className="relative z-10 px-4 py-3 border-t border-cf-line bg-cf-surface h-[144px] overflow-hidden flex flex-col justify-center">
            <AnimatePresence mode="wait">
              {phase === "verdict" ? (
                <motion.div
                  key={`${current.id}-verdict`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-2"
                >
                  <div
                    className={`flex items-start justify-between gap-2 p-2.5 rounded-xl border ${
                      isDismissed
                        ? "border-cf-ok/35 bg-cf-ok/[0.08]"
                        : current.severity === "high"
                        ? "border-cf-err/35 bg-cf-err/[0.08]"
                        : "border-cf-warn/35 bg-cf-warn/[0.08]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        {isDismissed ? (
                          <XCircle className="w-3.5 h-3.5 text-cf-ok shrink-0" />
                        ) : (
                          <AlertTriangle
                            className={`w-3.5 h-3.5 shrink-0 ${
                              current.severity === "high" ? "text-cf-err" : "text-cf-warn"
                            }`}
                          />
                        )}
                        <p
                          className={`text-xs font-semibold truncate ${
                            isDismissed ? "line-through text-cf-muted" : "text-cf-ink"
                          }`}
                        >
                          {current.findingTitle}
                        </p>
                      </div>
                      <p className="text-[11px] text-cf-muted mt-0.5">{current.verifierReason}</p>
                    </div>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                        isDismissed
                          ? "bg-cf-ok/15 text-cf-ok"
                          : "bg-cf-accent/15 text-cf-accent"
                      }`}
                    >
                      {isDismissed ? "DISMISSED" : "VERIFIED"}
                    </span>
                  </div>
                  {current.fixSnippet && !isDismissed && (
                    <div
                      className="px-2.5 py-1.5 rounded-lg bg-cf-inset border border-cf-line font-mono text-[11px] truncate"
                      style={{ color: "var(--success-text)" }}
                    >
                      + {current.fixSnippet}
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key={`${current.id}-status`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center justify-between text-xs text-cf-muted"
                >
                  <span className="font-mono">
                    {phase === "typing"
                      ? "Reading source file..."
                      : phase === "scanning"
                      ? "Secret Shield & static baseline..."
                      : "Running specialists & Critic verification..."}
                  </span>
                  <span className="flex gap-1">
                    {[0, 1, 2].map((d) => (
                      <span
                        key={d}
                        className="w-1.5 h-1.5 rounded-full bg-cf-accent animate-bounce"
                        style={{ animationDelay: `${d * 0.14}s` }}
                      />
                    ))}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Depth Layer 2: Floating 3D Secret Shield pill (top-left) */}
        <motion.div
          style={{ x: floatShiftX, y: floatShiftY, translateZ: 36 }}
          className="hidden sm:flex items-center gap-2 absolute -top-4 left-3 px-3 py-1.5 rounded-full border border-cf-line bg-cf-surface/95 backdrop-blur-xl shadow-[var(--shadow-card)] pointer-events-none z-30"
        >
          <span className="w-5 h-5 rounded-full bg-cf-ok/15 flex items-center justify-center">
            <LockKeyhole className="w-3 h-3 text-cf-ok" />
          </span>
          <span className="text-[11px] font-semibold text-cf-ink">Secret Shield</span>
          <span className="text-[10px] font-mono text-cf-ok">Active</span>
        </motion.div>

        {/* Depth Layer 3: Floating 3D Multi-Agent Verdict Card (bottom-right) */}
        <motion.div
          style={{ x: floatShiftX, y: floatShiftY, translateZ: 52 }}
          className="hidden sm:block absolute -bottom-5 right-3 w-48 p-3 rounded-2xl border border-cf-line bg-cf-surface/95 backdrop-blur-xl shadow-[var(--shadow-elevated)] pointer-events-none z-30"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-cf-subtle">
              Critic Gate
            </span>
            <span
              className={`w-2 h-2 rounded-full ${
                phase === "verdict" ? "bg-cf-ok" : "bg-cf-accent animate-pulse"
              }`}
            />
          </div>
          <p className="text-xs font-bold text-cf-ink">
            {phase === "verdict"
              ? isDismissed
                ? "False Positive Pruned"
                : "Finding Verified"
              : "Cross-checking evidence"}
          </p>
          <p className="text-[10px] text-cf-muted mt-0.5 font-mono">
            {completedAgents.length}/5 stages complete
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
}
