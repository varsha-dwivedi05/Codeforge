"use client";

import { motion } from "framer-motion";
import {
  Shield,
  Zap,
  ClipboardCheck,
  GitCompare,
  CheckCircle2,
  Loader2,
  FileCode2,
  Cpu,
  Lock,
} from "lucide-react";

interface ProgressStep {
  id: number;
  event: string;
  message: string;
  findings?: number;
  isComplete?: boolean;
  isError?: boolean;
}

export function LiveReviewProgress({
  steps,
}: {
  steps: ProgressStep[];
}) {
  const getIcon = (event: string) => {
    if (event.includes("secret"))
      return { icon: Lock, color: "text-cf-warn" };
    if (event.includes("parser"))
      return { icon: FileCode2, color: "text-cf-accent" };
    if (event.includes("orchestrator"))
      return { icon: Cpu, color: "text-cf-info" };
    if (event.includes("security"))
      return { icon: Shield, color: "text-cf-err" };
    if (event.includes("performance"))
      return { icon: Zap, color: "text-cf-accent" };
    if (event.includes("quality"))
      return { icon: ClipboardCheck, color: "text-cf-info" };
    if (event.includes("logic"))
      return { icon: GitCompare, color: "text-cf-ok" };
    if (event.includes("deduplication"))
      return { icon: CheckCircle2, color: "text-cf-accent" };
    return { icon: CheckCircle2, color: "text-cf-ok" };
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-cf-surface border border-cf-line rounded-2xl p-6 w-full max-w-lg max-h-[75vh] overflow-y-auto shadow-2xl"
      >
        <div className="flex items-center gap-3 mb-5">
          <div className="relative">
            <Loader2 className="w-6 h-6 text-cf-accent animate-spin" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-cf-ink">
              Analyzing your code
            </h3>
            <p className="text-xs text-cf-muted">
              Four AI agents working in parallel
            </p>
          </div>
        </div>

        <div className="space-y-2">
          {steps.map((step) => {
            const iconConfig = getIcon(step.event);
            const IconComponent = iconConfig.icon;
            return (
              <motion.div
                key={step.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className={`flex items-start gap-3 p-3 rounded-lg ${
                  step.isError
                    ? "bg-cf-err/10 border border-cf-err/25"
                    : step.isComplete
                    ? "bg-cf-ok/[0.08] border border-cf-ok/25"
                    : "bg-cf-elevated"
                }`}
              >
                <IconComponent
                  className={`w-4 h-4 ${iconConfig.color} shrink-0 mt-0.5`}
                />
                <div className="flex-1 min-w-0">
                  <p
                    className={`text-sm ${
                      step.isError
                        ? "text-cf-err"
                        : step.isComplete
                        ? "text-cf-ok"
                        : "text-cf-ink"
                    }`}
                  >
                    {step.message}
                  </p>
                  {step.findings !== undefined && (
                    <p className="text-xs text-cf-muted mt-0.5">
                      {step.findings} finding{step.findings !== 1 ? "s" : ""}
                    </p>
                  )}
                </div>
                {step.isComplete && (
                  <CheckCircle2 className="w-4 h-4 text-cf-ok shrink-0" />
                )}
              </motion.div>
            );
          })}

          {steps.length === 0 && (
            <div className="flex items-center justify-center py-10">
              <div className="flex gap-2">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="w-2.5 h-2.5 rounded-full bg-cf-accent animate-bounce"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}