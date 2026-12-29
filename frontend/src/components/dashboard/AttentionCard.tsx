"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, AlertTriangle, AlertCircle, CheckCircle2 } from "lucide-react";

interface AttentionItem {
  review_id: number;
  severity: string;
  title: string;
  location: string;
  agent: string;
}

const severityConfig: Record<string, any> = {
  critical: {
    badge: "CRITICAL",
    color: "text-cf-err",
    bg: "bg-cf-err/10",
    border: "border-cf-err/25",
    icon: AlertTriangle,
  },
  high: {
    badge: "HIGH",
    color: "text-cf-err",
    bg: "bg-cf-err/10",
    border: "border-cf-err/20",
    icon: AlertTriangle,
  },
  medium: {
    badge: "MEDIUM",
    color: "text-cf-warn",
    bg: "bg-cf-warn/10",
    border: "border-cf-warn/20",
    icon: AlertCircle,
  },
  low: {
    badge: "LOW",
    color: "text-cf-accent",
    bg: "bg-cf-accent-light/10",
    border: "border-cf-accent-light/20",
    icon: AlertCircle,
  },
};

export function AttentionCard({ items = [] }: { items?: AttentionItem[] }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3, duration: 0.4 }}
      className="p-5 rounded-xl border border-cf-line bg-cf-surface h-full flex flex-col"
    >
      <h3 className="text-sm font-semibold text-cf-ink mb-4">Needs your attention</h3>

      {items.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
          <CheckCircle2 className="w-8 h-8 text-cf-accent mb-2" />
          <p className="text-sm text-cf-ink">No priority findings yet</p>
          <p className="text-xs text-cf-muted mt-1">
            Run a review to surface top issues here.
          </p>
        </div>
      ) : (
        <div className="space-y-3 flex-1">
          {items.slice(0, 4).map((item, i) => {
            const config = severityConfig[item.severity?.toLowerCase()] || severityConfig.low;
            const IconComponent = config.icon;
            return (
              <Link
                key={`${item.review_id}-${i}`}
                href={`/reviews/${item.review_id}`}
                className={`block p-3 rounded-lg border ${config.border} ${config.bg} hover:opacity-90 transition-opacity`}
              >
                <div className="flex items-start gap-3">
                  <IconComponent className={`w-4 h-4 ${config.color} shrink-0 mt-0.5`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-[10px] font-bold ${config.color}`}>
                        {config.badge}
                      </span>
                      <span className="text-xs text-cf-muted truncate">{item.agent}</span>
                    </div>
                    <p className="text-sm font-medium text-cf-ink truncate">{item.title}</p>
                    <p className="text-xs text-cf-muted mt-0.5 font-mono truncate">{item.location}</p>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-cf-muted shrink-0" />
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <Link
        href="/reviews"
        className="block w-full mt-4 text-xs text-cf-accent hover:underline text-center"
      >
        View all reviews
      </Link>
    </motion.div>
  );
}
