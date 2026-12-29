"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { ShieldAlert, Code2, Activity, Cpu } from "lucide-react";
import { api } from "@/lib/api";

export default function InsightsPage() {
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getDashboardSummary()
      .then((data) => setSummary(data))
      .catch(() => setSummary(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="py-20 text-center text-cf-muted">Loading insights...</div>;
  }

  const insights = summary?.insights || {
    top_cwes: [],
    agent_issue_counts: {},
    language_counts: [],
    telemetry: null,
  };
  const telemetry = insights.telemetry || {
    total_llm_calls: 0,
    total_tokens: 0,
    avg_latency_ms: 0,
    fallback_count: 0,
    fallback_rate: 0,
    provider_usage: [],
    verifier_verified: 0,
    verifier_dismissed: 0,
  };

  const agentChartData = Object.entries(insights.agent_issue_counts || {}).map(
    ([agent, count]) => ({ agent, count })
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-cf-ink">Insights & AI Telemetry</h1>
        <p className="text-sm text-cf-muted mt-1">
          Real review patterns, model usage, latency, failover rate, and Critic Verifier stats
        </p>
      </div>

      {/* AI Telemetry KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="p-4 rounded-xl border border-cf-line bg-cf-surface">
          <p className="text-xs text-cf-muted">Total Tokens</p>
          <p className="text-2xl font-bold text-cf-ink mt-1">
            {Number(telemetry.total_tokens || 0).toLocaleString()}
          </p>
          <p className="text-[11px] text-cf-muted mt-1">
            {telemetry.total_llm_calls || 0} LLM calls
          </p>
        </div>
        <div className="p-4 rounded-xl border border-cf-line bg-cf-surface">
          <p className="text-xs text-cf-muted">Avg Review Latency</p>
          <p className="text-2xl font-bold text-cf-accent mt-1">
            {telemetry.avg_latency_ms ? `${(telemetry.avg_latency_ms / 1000).toFixed(1)}s` : "—"}
          </p>
          <p className="text-[11px] text-cf-muted mt-1">End-to-end multi-agent</p>
        </div>
        <div className="p-4 rounded-xl border border-cf-line bg-cf-surface">
          <p className="text-xs text-cf-muted">Provider Failover Rate</p>
          <p className="text-2xl font-bold text-cf-warn mt-1">
            {telemetry.fallback_rate || 0}%
          </p>
          <p className="text-[11px] text-cf-muted mt-1">
            {telemetry.fallback_count || 0} fallback call(s)
          </p>
        </div>
        <div className="p-4 rounded-xl border border-cf-line bg-cf-surface">
          <p className="text-xs text-cf-muted">Critic Verifier</p>
          <p className="text-2xl font-bold text-cf-accent mt-1">
            {telemetry.verifier_verified || 0}
            <span className="text-sm text-cf-muted font-normal"> / {telemetry.verifier_dismissed || 0}</span>
          </p>
          <p className="text-[11px] text-cf-muted mt-1">Verified / dismissed</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="p-5 rounded-xl border border-cf-line bg-cf-surface">
          <h2 className="text-sm font-semibold text-cf-ink flex items-center gap-2 mb-4">
            <Activity className="w-4 h-4 text-cf-accent" />
            Findings by Agent
          </h2>
          {agentChartData.some((d) => Number(d.count) > 0) ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={agentChartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" strokeOpacity={0.6} />
                  <XAxis dataKey="agent" stroke="var(--text-muted)" fontSize={11} />
                  <YAxis stroke="var(--text-muted)" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      background: "var(--surface)",
                      border: "1px solid var(--border-color)",
                      borderRadius: "10px",
                      color: "var(--text-primary)",
                      boxShadow: "var(--shadow-card)",
                    }}
                  />
                  <Bar dataKey="count" fill="var(--accent)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-cf-muted py-16 text-center">
              No findings logged yet.
            </p>
          )}
        </div>

        <div className="p-5 rounded-xl border border-cf-line bg-cf-surface">
          <h2 className="text-sm font-semibold text-cf-ink flex items-center gap-2 mb-4">
            <ShieldAlert className="w-4 h-4 text-cf-warn" />
            Top CWE Categories
          </h2>
          {insights.top_cwes?.length > 0 ? (
            <div className="space-y-3">
              {insights.top_cwes.map((item: { cwe: string; count: number }) => (
                <div
                  key={item.cwe}
                  className="flex items-center justify-between p-3 rounded-lg bg-cf-elevated"
                >
                  <span className="text-sm font-mono text-cf-accent font-medium">{item.cwe}</span>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-cf-warn/12 text-cf-warn font-semibold">
                    {item.count} finding{item.count !== 1 ? "s" : ""}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-cf-muted py-16 text-center">
              No CWE references recorded yet.
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-xl border border-cf-line bg-cf-surface">
          <h2 className="text-sm font-semibold text-cf-ink flex items-center gap-2 mb-4">
            <Cpu className="w-4 h-4 text-cf-accent" />
            Provider Usage
          </h2>
          {telemetry.provider_usage?.length > 0 ? (
            <div className="space-y-2">
              {telemetry.provider_usage.map((item: { provider: string; count: number }) => (
                <div
                  key={item.provider}
                  className="flex items-center justify-between p-3 rounded-lg bg-cf-elevated text-sm"
                >
                  <span className="font-mono text-cf-ink truncate">{item.provider}</span>
                  <span className="text-xs text-cf-muted shrink-0 ml-2">
                    {item.count} call{item.count !== 1 ? "s" : ""}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-cf-muted">
              Run a new review to populate live provider telemetry.
            </p>
          )}
        </div>

        <div className="p-5 rounded-xl border border-cf-line bg-cf-surface">
          <h2 className="text-sm font-semibold text-cf-ink flex items-center gap-2 mb-4">
            <Code2 className="w-4 h-4 text-cf-info" />
            Languages Reviewed
          </h2>
          {insights.language_counts?.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {insights.language_counts.map((item: { language: string; count: number }) => (
                <div
                  key={item.language}
                  className="px-3.5 py-2 rounded-lg bg-cf-elevated border border-cf-line text-sm text-cf-ink"
                >
                  <span className="capitalize font-medium">{item.language}</span>
                  <span className="ml-2 text-xs text-cf-muted">{item.count}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-cf-muted">
              Complete a review to see language distribution.
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
}
