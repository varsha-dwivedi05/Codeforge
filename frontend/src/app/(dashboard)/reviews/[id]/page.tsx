"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  ArrowLeft,
  Shield,
  AlertTriangle,
  CheckCircle2,
  Info,
  Clock,
  Trash2,
  FileJson,
  FileText,
  ShieldCheck,
} from "lucide-react";
import toast from "react-hot-toast";
import { api } from "@/lib/api";
import { API_URL } from "@/lib/utils";
import { CodeDiffBlock } from "@/components/CodeDiffBlock";

const severityConfig: Record<string, { color: string; bg: string; border: string; icon: any }> = {
  critical: { color: "text-cf-err", bg: "bg-cf-err/12", border: "border-cf-err/30", icon: AlertTriangle },
  high: { color: "text-cf-warn", bg: "bg-cf-warn/12", border: "border-cf-warn/30", icon: Shield },
  medium: { color: "text-cf-warn", bg: "bg-cf-warn/12", border: "border-cf-warn/30", icon: Info },
  low: { color: "text-cf-info", bg: "bg-cf-info/12", border: "border-cf-info/30", icon: CheckCircle2 },
};

export default function ReviewDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [review, setReview] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [agentFilter, setAgentFilter] = useState("all");

  useEffect(() => {
    if (!id) return;
    api
      .getReview(Number(id))
      .then((data) => setReview(data))
      .catch((err) => setError(err.message || "Failed to load review"))
      .finally(() => setLoading(false));
  }, [id]);

  const handleDownloadJSON = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/reviews/${id}/export`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `codeforge-review-${id}.json`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success("JSON report downloaded");
    } catch {
      toast.error("Failed to download JSON report");
    }
  };

  const handleDownloadPDF = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/reviews/${id}/pdf`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error("Failed");
      const html = await res.text();
      const newWindow = window.open("", "_blank");
      if (newWindow) {
        newWindow.document.write(html);
        newWindow.document.close();
      } else {
        toast.error("Pop-up blocked — please allow pop-ups to export the PDF report.");
      }
    } catch {
      toast.error("Failed to generate PDF report");
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this review permanently?")) return;
    try {
      await api.deleteReview(Number(id));
      toast.success("Review deleted");
      router.push("/reviews");
    } catch {
      toast.error("Failed to delete review");
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 flex justify-center">
        <div className="flex gap-2">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="w-2.5 h-2.5 rounded-full bg-cf-accent animate-bounce"
              style={{ animationDelay: `${i * 0.14}s` }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (error || !review) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <AlertTriangle className="w-12 h-12 text-cf-warn mx-auto mb-4" />
        <h2 className="text-lg font-semibold mb-2">Unable to load review</h2>
        <p className="text-cf-muted mb-6">{error || "Review not found."}</p>
        <Link href="/reviews" className="btn-primary inline-flex items-center gap-2 text-sm">
          <ArrowLeft className="w-4 h-4" /> Back to Reviews
        </Link>
      </div>
    );
  }

  const allIssues: any[] = review.issues || [];
  const attackChains: any[] = review.attack_chains || [];
  const healthScore = review.code_health_score ?? 0;
  const verifier = review.agent_statuses?.verifier;
  const criticVerified = Number(verifier?.verified || 0);
  const criticDismissed = Number(verifier?.dismissed || 0);
  const showCriticStrip =
    verifier?.status === "completed" && (criticVerified > 0 || criticDismissed > 0);

  const uniqueAgents = Array.from(
    new Set(
      allIssues.flatMap((i) =>
        String(i.agent_name || "unknown")
          .split(",")
          .map((a) => a.trim())
          .filter(Boolean)
      )
    )
  );

  const filteredIssues = allIssues.filter((issue) => {
    const sevMatch =
      severityFilter === "all" || (issue.severity || "").toLowerCase() === severityFilter;
    const agentMatch =
      agentFilter === "all" ||
      String(issue.agent_name || "")
        .split(",")
        .map((a) => a.trim())
        .includes(agentFilter);
    return sevMatch && agentMatch;
  });

  return (
    <div className="w-full py-2">
      <Link
        href="/reviews"
        className="inline-flex items-center gap-1.5 text-sm text-cf-muted hover:text-cf-ink mb-5 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Reviews
      </Link>

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-cf-ink tracking-tight">
            {review.title || `Review #${review.review_id || id}`}
          </h1>
          <p className="text-xs font-mono text-cf-muted mt-1.5 flex items-center gap-2 flex-wrap">
            <Clock className="w-3.5 h-3.5" />
            {review.processing_time_ms
              ? review.processing_time_ms < 100
                ? "<0.1s"
                : `${(review.processing_time_ms / 1000).toFixed(1)}s`
              : "Completed"}
            {review.language && (
              <>
                <span>·</span>
                <span className="capitalize">{review.language}</span>
              </>
            )}
            <span>·</span>
            <span>{review.coverage || 0}% coverage</span>
          </p>
        </div>

        <div className="px-5 py-3 surface-card text-right">
          <p className="text-[10px] font-mono text-cf-subtle uppercase tracking-wider">
            Health Score
          </p>
          <p
            className={`text-3xl font-bold leading-none mt-1 ${
              healthScore >= 85
                ? "text-cf-ok"
                : healthScore >= 65
                ? "text-cf-warn"
                : "text-cf-err"
            }`}
          >
            {Math.round(healthScore)}
            <span className="text-sm text-cf-subtle font-normal">/100</span>
          </p>
        </div>
      </div>

      {/* Critic Verification Summary (only shown when findings were audited) */}
      {showCriticStrip && (
        <div className="mb-6 px-4 py-2.5 surface-card inline-flex items-center gap-2 text-xs">
          <ShieldCheck className="w-4 h-4 text-cf-ok shrink-0" />
          <span className="text-cf-muted">
            Critic audited:{" "}
            <strong className="text-cf-ok">{criticVerified} verified</strong>
            {criticDismissed > 0 && (
              <>
                {" · "}
                <strong className="text-cf-err">{criticDismissed} false positive{criticDismissed !== 1 ? "s" : ""} dismissed</strong>
              </>
            )}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-semibold text-base flex items-center gap-2 text-cf-ink">
              <AlertTriangle className="w-4 h-4 text-cf-warn" />
              Findings ({filteredIssues.length}
              {filteredIssues.length !== allIssues.length ? ` of ${allIssues.length}` : ""})
            </h2>

            {allIssues.length > 0 && (
              <div className="flex items-center gap-1 flex-wrap">
                {["all", "critical", "high", "medium", "low"].map((sev) => {
                  const active = severityFilter === sev;
                  return (
                    <button
                      key={sev}
                      onClick={() => setSeverityFilter(sev)}
                      className={`relative px-2.5 py-1 rounded-md text-[11px] font-medium capitalize transition-colors ${
                        active ? "text-cf-ink" : "text-cf-muted hover:text-cf-ink"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="severity-pill"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-md bg-cf-elevated border border-cf-line"
                        />
                      )}
                      <span className="relative z-10">{sev}</span>
                    </button>
                  );
                })}
                {uniqueAgents.length > 1 && (
                  <select
                    value={agentFilter}
                    onChange={(e) => setAgentFilter(e.target.value)}
                    className="rounded-md px-2 py-1 text-[11px] ml-1"
                  >
                    <option value="all">All agents</option>
                    {uniqueAgents.map((ag) => (
                      <option key={ag} value={ag}>
                        {ag}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}
          </div>

          {filteredIssues.length === 0 ? (
            <div className="surface-card p-12 text-center">
              <CheckCircle2 className="w-11 h-11 text-cf-ok mx-auto mb-3" />
              <p className="font-medium text-cf-ink">
                {allIssues.length === 0
                  ? "No supported issues detected"
                  : "No findings match these filters"}
              </p>
              <p className="text-xs text-cf-subtle mt-1">
                {allIssues.length === 0
                  ? "This does not guarantee the code is completely free of bugs."
                  : "Reset filters to inspect all findings."}
              </p>
            </div>
          ) : (
            filteredIssues.map((issue: any, i: number) => {
              const sev = (issue.severity || "low").toLowerCase();
              const config = severityConfig[sev] || severityConfig.low;
              const IconComponent = config.icon;
              const assumptions: string[] = Array.isArray(issue.assumptions)
                ? issue.assumptions
                : [];
              const verifierNote = assumptions.find((a) => a.startsWith("Verifier ("));
              const syntaxVerified = assumptions.some((a) => a.startsWith("Syntax verified"));
              const otherAssumptions = assumptions.filter(
                (a) => !a.startsWith("Verifier (") && !a.startsWith("Syntax verified")
              );

              return (
                <motion.div
                  key={issue.id || i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.03 * i, duration: 0.25 }}
                  className="surface-card p-5"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-9 h-9 rounded-lg ${config.bg} border ${config.border} flex items-center justify-center shrink-0`}
                    >
                      <IconComponent className={`w-4 h-4 ${config.color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${config.bg} ${config.color}`}
                        >
                          {sev}
                        </span>
                        <span className="text-xs font-mono text-cf-muted">
                          {issue.agent_name}
                        </span>
                        {issue.cwe_reference && (
                          <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-cf-elevated text-cf-ink border border-cf-line">
                            {issue.cwe_reference}
                          </span>
                        )}
                        {issue.line_start && (
                          <span className="text-[11px] font-mono text-cf-subtle">
                            line {issue.line_start}
                          </span>
                        )}
                        {issue.agents_count > 1 && (
                          <span className="text-[11px] px-1.5 py-0.5 rounded bg-cf-ok/12 text-cf-ok">
                            {issue.agents_count}x corroborated
                          </span>
                        )}
                      </div>

                      <h3 className="font-semibold text-cf-ink">{issue.title}</h3>
                      <p className="text-sm text-cf-muted mt-1 leading-relaxed">
                        {issue.description}
                      </p>

                      {verifierNote && (
                        <div className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-md bg-cf-ok/10 border border-cf-ok/25 text-cf-ok">
                          <ShieldCheck className="w-3 h-3 shrink-0" />
                          <span>{verifierNote}</span>
                        </div>
                      )}

                      {(issue.evidence || issue.suggested_fix) && (
                        <CodeDiffBlock
                          before={issue.evidence}
                          after={issue.suggested_fix}
                          startLine={issue.line_start || undefined}
                          syntaxVerified={syntaxVerified}
                        />
                      )}

                      {otherAssumptions.length > 0 && (
                        <p className="mt-2 text-[11px] text-cf-subtle">
                          Assumptions: {otherAssumptions.join(" · ")}
                        </p>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>

        {/* Right Column */}
        <div className="space-y-4">
          {attackChains.length > 0 && (
            <div className="rounded-xl p-5 border border-cf-err/30 bg-cf-err/[0.06]">
              <h3 className="font-semibold text-cf-err mb-3 flex items-center gap-2 text-sm">
                <Shield className="w-4 h-4" /> Potential Attack Paths
              </h3>
              {attackChains.map((ac: any, i: number) => (
                <div key={ac.id || i} className="space-y-2.5 mb-4 last:mb-0">
                  <div>
                    <p className="text-[11px] text-cf-muted mb-1">Entry Point</p>
                    <code className="text-xs text-cf-err break-all font-mono">
                      {ac.entry_point}
                    </code>
                  </div>
                  <div className="space-y-1">
                    {(ac.steps || []).map((step: string, j: number) => (
                      <div key={j} className="flex items-start gap-2 text-xs text-cf-muted">
                        <span className="text-cf-err font-bold shrink-0">{j + 1}.</span>
                        <span>{step}</span>
                      </div>
                    ))}
                  </div>
                  <div className="p-2.5 rounded-lg bg-cf-err/10 text-xs text-cf-err font-medium">
                    Impact: {ac.impact}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="surface-card p-5">
            <h3 className="font-semibold text-sm text-cf-ink mb-3">Analysis Coverage</h3>
            <div className="space-y-2 mb-3">
              {[
                { key: "security", name: "Security Agent" },
                { key: "performance", name: "Performance Agent" },
                { key: "quality", name: "Quality Agent" },
                { key: "logic", name: "Logic Agent" },
              ].map((agent) => {
                const statusData = review.agent_statuses?.[agent.key];
                const status = statusData?.status || "failed";
                return (
                  <div
                    key={agent.key}
                    className="flex items-center justify-between py-2 border-b border-cf-line/70 last:border-0"
                  >
                    <span className="text-xs text-cf-ink">{agent.name}</span>
                    {status === "completed" ? (
                      <span className="flex items-center gap-1.5 text-xs text-cf-ok">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5 text-xs text-cf-subtle">
                        <Clock className="w-3.5 h-3.5" /> Unavailable
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="flex items-center gap-3">
              <div className="flex-1 h-1.5 bg-cf-inset rounded-full overflow-hidden">
                <div
                  className="h-full bg-cf-accent rounded-full"
                  style={{ width: `${review.coverage || 0}%` }}
                />
              </div>
              <span className="text-xs font-mono font-semibold text-cf-ink">
                {review.coverage || 0}%
              </span>
            </div>
          </div>

          {Array.isArray(review.rag_context_used) && review.rag_context_used.length > 0 && (
            <div className="surface-card p-5">
              <h3 className="font-semibold text-sm text-cf-ink mb-3">
                Files & Context Used
              </h3>
              <ul className="space-y-1.5 text-xs font-mono text-cf-muted">
                {review.rag_context_used.map((file: string, i: number) => (
                  <li key={`${file}-${i}`} className="truncate">
                    • {file}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-2">
            <button
              onClick={handleDownloadJSON}
              className="w-full btn-secondary py-2.5 flex items-center justify-center gap-2 text-xs"
            >
              <FileJson className="w-3.5 h-3.5 text-cf-accent" /> Download JSON
            </button>
            <button
              onClick={handleDownloadPDF}
              className="w-full btn-primary py-2.5 flex items-center justify-center gap-2 text-xs"
            >
              <FileText className="w-3.5 h-3.5" /> Export PDF Report
            </button>
            <button
              onClick={handleDelete}
              className="w-full py-2.5 rounded-lg border border-cf-err/30 bg-cf-err/10 flex items-center justify-center gap-2 text-cf-err text-xs font-medium hover:bg-cf-err/20 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete Review
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
