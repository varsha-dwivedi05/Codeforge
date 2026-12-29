"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileCode2,
  Shield,
  Zap,
  ClipboardCheck,
  GitCompare,
  CheckCircle2,
  AlertTriangle,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";

const steps = [
  { id: 0, tag: "01", title: "Shield & Context", icon: LockKeyhole },
  { id: 1, tag: "02", title: "4 Agents + Rules", icon: FileCode2 },
  { id: 2, tag: "03", title: "Critic & Report", icon: ShieldCheck },
];

const agents = [
  { name: "Security Agent", icon: Shield, color: "text-cf-err", finding: "CWE-89 · line 47" },
  { name: "Performance Agent", icon: Zap, color: "text-cf-warn", finding: "N+1 · line 82" },
  { name: "Quality Agent", icon: ClipboardCheck, color: "text-cf-info", finding: "Clean" },
  { name: "Logic Agent", icon: GitCompare, color: "text-cf-ok", finding: "Intent gap" },
];

export function HowItWorksAnimation() {
  const [currentStep, setCurrentStep] = useState(0);
  const [completedAgents, setCompletedAgents] = useState<number[]>([]);
  const [isInView, setIsInView] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isInView) return;
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];

    const cycle = () => {
      if (cancelled) return;
      setCurrentStep(0);
      setCompletedAgents([]);

      timers.push(setTimeout(() => !cancelled && setCurrentStep(1), 2400));
      agents.forEach((_, idx) => {
        timers.push(
          setTimeout(
            () =>
              !cancelled &&
              setCompletedAgents((prev) => (prev.includes(idx) ? prev : [...prev, idx])),
            2800 + idx * 450
          )
        );
      });
      timers.push(setTimeout(() => !cancelled && setCurrentStep(2), 5000));
      timers.push(setTimeout(cycle, 9000));
    };

    cycle();
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [isInView]);

  return (
    <div
      ref={containerRef}
      className="surface-card overflow-hidden select-none pointer-events-none"
    >
      <div className="grid grid-cols-3 border-b border-cf-line bg-cf-inset/75">
        {steps.map((step, idx) => {
          const isSelected = idx === currentStep;
          return (
            <div
              key={step.id}
              className={`relative px-3.5 py-3.5 text-left transition-colors ${
                isSelected ? "text-cf-ink" : "text-cf-subtle"
              }`}
            >
              <span
                className={`block text-[10px] font-mono mb-0.5 ${
                  isSelected ? "text-cf-accent font-semibold" : "text-cf-subtle"
                }`}
              >
                STEP {step.tag}
              </span>
              <span className="text-xs font-semibold block truncate">{step.title}</span>
              {isSelected && (
                <motion.span
                  layoutId="pipeline-auto-underline"
                  transition={{ type: "spring", stiffness: 360, damping: 32 }}
                  className="absolute left-0 right-0 bottom-0 h-[2px] bg-gradient-to-r from-cf-accent to-cf-orchid"
                />
              )}
            </div>
          );
        })}
      </div>

      <div className="p-6 h-[304px] overflow-hidden flex items-center justify-center">
        <AnimatePresence mode="wait">
          {currentStep === 0 && (
            <motion.div
              key="step0"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.25 }}
              className="w-full space-y-3"
            >
              <div className="w-14 h-14 rounded-2xl bg-cf-accent/12 border border-cf-accent/25 flex items-center justify-center mx-auto mb-4 animate-float">
                <LockKeyhole className="w-7 h-7 text-cf-accent" />
              </div>
              {[
                { label: "Credential scan", value: "Masked before analysis" },
                { label: "Pull Request diff", value: "Changed hunks isolated" },
                { label: "Supporting context", value: "Import & symbol ranked" },
              ].map((row, idx) => (
                <motion.div
                  key={row.label}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.08 }}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-cf-inset/80 border border-cf-line text-xs"
                >
                  <span className="text-cf-ink font-medium">{row.label}</span>
                  <span className="font-mono text-cf-ok">{row.value}</span>
                </motion.div>
              ))}
            </motion.div>
          )}

          {currentStep === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="w-full space-y-2.5"
            >
              <p className="text-[11px] font-mono text-cf-subtle text-center mb-2">
                Running specialist agents in parallel
              </p>
              {agents.map((agent, idx) => {
                const done = completedAgents.includes(idx);
                return (
                  <div
                    key={agent.name}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border transition-all duration-200 ${
                      done
                        ? "border-cf-ok/35 bg-cf-ok/[0.08]"
                        : "border-cf-line bg-cf-inset/70"
                    }`}
                  >
                    <agent.icon className={`w-4 h-4 ${agent.color}`} />
                    <span className="text-xs font-semibold text-cf-ink flex-1">
                      {agent.name}
                    </span>
                    {done ? (
                      <span className="text-[11px] font-mono text-cf-ok flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {agent.finding}
                      </span>
                    ) : (
                      <span className="flex gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-cf-accent animate-bounce" />
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-cf-accent animate-bounce"
                          style={{ animationDelay: "0.14s" }}
                        />
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-cf-accent animate-bounce"
                          style={{ animationDelay: "0.28s" }}
                        />
                      </span>
                    )}
                  </div>
                );
              })}
            </motion.div>
          )}

          {currentStep === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.25 }}
              className="w-full space-y-3"
            >
              <div className="p-3.5 rounded-xl bg-cf-err/[0.08] border border-cf-err/30">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-cf-err" />
                    <span className="text-xs font-semibold text-cf-ink">
                      CWE-89 · SQL Injection
                    </span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cf-ok/15 text-cf-ok font-semibold">
                    VERIFIED
                  </span>
                </div>
                <p className="text-[11px] text-cf-muted mt-1">
                  Line 47 — Critic confirmed unparameterized query with user input.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-cf-inset/80 border border-cf-line">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-cf-ink">Code Health Score</span>
                  <span className="text-2xl font-bold font-mono text-cf-ok">72</span>
                </div>
                <div className="w-full h-2 bg-cf-elevated rounded-full mt-2 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: "72%" }}
                    transition={{ duration: 0.85, ease: "easeOut" }}
                    className="h-full bg-gradient-to-r from-cf-accent to-cf-orchid rounded-full"
                  />
                </div>
              </div>
              <p className="text-[11px] font-mono text-center text-cf-subtle">
                False positives pruned · Export JSON / PDF
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
