"use client";

import { motion } from "framer-motion";
import { CheckCircle2, XCircle, Shield, Zap, ClipboardCheck, GitCompare } from "lucide-react";

interface AgentItem {
  id: "security" | "performance" | "quality" | "logic";
  name: string;
  responsibility: string;
  status: string;
  findings: number;
}

const agentIcons = {
  security: { icon: Shield, color: "text-cf-err", bg: "bg-cf-err/10" },
  performance: { icon: Zap, color: "text-cf-info", bg: "bg-cf-info/10" },
  quality: { icon: ClipboardCheck, color: "text-cf-accent", bg: "bg-cf-accent-light/10" },
  logic: { icon: GitCompare, color: "text-cf-accent", bg: "bg-cf-accent/10" },
};

const defaultAgents: AgentItem[] = [
  { id: "security", name: "Security Agent", responsibility: "Threat detection", status: "idle", findings: 0 },
  { id: "performance", name: "Performance Agent", responsibility: "Runtime efficiency", status: "idle", findings: 0 },
  { id: "quality", name: "Quality Agent", responsibility: "Maintainability", status: "idle", findings: 0 },
  { id: "logic", name: "Logic Agent", responsibility: "Intent consistency", status: "idle", findings: 0 },
];

export function AgentCoverage({
  agents = [],
  coverage = 0,
}: {
  agents?: AgentItem[];
  coverage?: number;
}) {
  const displayAgents = agents.length > 0 ? agents : defaultAgents;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.35, duration: 0.4 }}
      className="p-5 rounded-xl border border-cf-line bg-cf-surface h-full"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-cf-ink">Latest review coverage</h3>
        <span className="text-xs text-cf-accent bg-cf-accent/10 px-2 py-1 rounded-lg font-medium">
          {agents.length > 0 ? `${coverage}% coverage` : "Ready"}
        </span>
      </div>

      <div className="space-y-3">
        {displayAgents.map((agent) => {
          const config = agentIcons[agent.id] || agentIcons.security;
          const IconComponent = config.icon;
          const isComplete = agent.status === "complete";
          const isIdle = agent.status === "idle";
          return (
            <div
              key={agent.id}
              className="flex items-center gap-3 p-3 rounded-lg bg-cf-elevated"
            >
              <div className={`w-8 h-8 rounded-lg ${config.bg} flex items-center justify-center shrink-0`}>
                <IconComponent className={`w-4 h-4 ${config.color}`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-cf-ink">{agent.name}</p>
                <p className="text-xs text-cf-muted">{agent.responsibility}</p>
              </div>
              <div className="text-right shrink-0">
                {isIdle ? (
                  <span className="text-xs text-cf-muted">Standby</span>
                ) : isComplete ? (
                  <>
                    <div className="flex items-center gap-1 justify-end">
                      <CheckCircle2 className="w-3.5 h-3.5 text-cf-accent" />
                      <span className="text-xs text-cf-accent font-medium">Complete</span>
                    </div>
                    <p className="text-xs text-cf-muted mt-0.5">{agent.findings} findings</p>
                  </>
                ) : (
                  <div className="flex items-center gap-1 justify-end">
                    <XCircle className="w-3.5 h-3.5 text-cf-err" />
                    <span className="text-xs text-cf-err font-medium">Unavailable</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-xs text-cf-muted text-center mt-4">
        AI suggestions · Developer decisions
      </p>
    </motion.div>
  );
}
