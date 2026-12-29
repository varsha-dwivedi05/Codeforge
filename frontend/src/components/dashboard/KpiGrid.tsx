"use client";

import { motion } from "framer-motion";
import {
  ClipboardCheck,
  Activity,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react";

interface KpisProps {
  kpis?: {
    total_reviews: number;
    avg_health_score: number;
    total_issues: number;
    critical_and_high: number;
    avg_coverage: number;
    latest_coverage?: number;
  };
}

export function KpiGrid({ kpis }: KpisProps) {
  const totalReviews = kpis?.total_reviews ?? 0;
  const avgHealth = kpis?.avg_health_score ?? 0;
  const totalIssues = kpis?.total_issues ?? 0;
  const critHigh = kpis?.critical_and_high ?? 0;
  const avgCoverage = kpis?.avg_coverage ?? 0;
  const latestCoverage = kpis?.latest_coverage ?? 0;

  const cards = [
    {
      label: "Reviews Completed",
      value: String(totalReviews),
      supportingText: totalReviews === 0 ? "Run your first review" : "Total saved reviews",
      icon: ClipboardCheck,
      color: "text-cf-accent",
      bg: "bg-cf-accent-light/10",
    },
    {
      label: "Average Health",
      value: totalReviews > 0 ? `${Math.round(avgHealth)}/100` : "—",
      supportingText: totalReviews > 0 ? "Across all reviews" : "No scores yet",
      icon: Activity,
      color: "text-cf-accent",
      bg: "bg-cf-accent/10",
    },
    {
      label: "Findings Logged",
      value: String(totalIssues),
      supportingText: `${critHigh} critical / high`,
      icon: AlertTriangle,
      color: "text-cf-warn",
      bg: "bg-cf-warn/10",
    },
    {
      label: "Analysis Coverage",
      value: totalReviews > 0 ? `${avgCoverage}%` : "—",
      supportingText: totalReviews > 0 ? `Latest: ${latestCoverage}% agents` : "4 AI agents available",
      icon: ShieldCheck,
      color: "text-cf-info",
      bg: "bg-cf-info/10",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
      {cards.map((kpi, i) => {
        const IconComponent = kpi.icon;
        return (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 * i, duration: 0.4 }}
            className="p-5 rounded-xl border border-cf-line bg-cf-surface hover:border-cf-strong hover:-translate-y-0.5 transition-all"
          >
            <div className="flex items-start justify-between mb-3">
              <span className="text-xs text-cf-muted font-medium">{kpi.label}</span>
              <div className={`w-8 h-8 rounded-lg ${kpi.bg} flex items-center justify-center`}>
                <IconComponent className={`w-4 h-4 ${kpi.color}`} />
              </div>
            </div>
            <p className="text-2xl font-bold text-cf-ink">{kpi.value}</p>
            <p className="text-xs text-cf-muted mt-1.5">{kpi.supportingText}</p>
          </motion.div>
        );
      })}
    </div>
  );
}
