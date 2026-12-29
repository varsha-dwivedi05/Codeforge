"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  GitCompare,
  TrendingUp,
  TrendingDown,
  Minus,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Plus,
} from "lucide-react";
import toast from "react-hot-toast";
import { api } from "@/lib/api";

function issueKey(issue: any): string {
  const cwe = String(issue.cwe_reference || "").trim().toLowerCase();
  const title = String(issue.title || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
  return cwe ? `cwe:${cwe}` : `title:${title}`;
}

function formatSeconds(ms?: number): string {
  if (!ms) return "—";
  return ms < 100 ? "<0.1s" : `${(ms / 1000).toFixed(1)}s`;
}

export default function ComparePage() {
  const [reviews, setReviews] = useState<any[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [id1, setId1] = useState("");
  const [id2, setId2] = useState("");
  const [review1, setReview1] = useState<any>(null);
  const [review2, setReview2] = useState<any>(null);
  const [loadingPair, setLoadingPair] = useState(false);

  useEffect(() => {
    api
      .getReviews(1, 50)
      .then((data) => setReviews(data.items || []))
      .catch(() => setReviews([]))
      .finally(() => setLoadingList(false));
  }, []);

  const loadReview = async (
    raw: string,
    setId: (v: string) => void,
    setData: (d: any) => void
  ) => {
    setId(raw);
    const id = Number(raw);
    if (!raw || !Number.isFinite(id) || id <= 0) {
      setData(null);
      return;
    }
    setLoadingPair(true);
    try {
      const data = await api.getReview(id);
      setData(data);
    } catch {
      setData(null);
      toast.error("Could not load selected review");
    } finally {
      setLoadingPair(false);
    }
  };

  const diff = useMemo(() => {
    if (!review1 || !review2) return null;
    const baseIssues: any[] = review1.issues || [];
    const targetIssues: any[] = review2.issues || [];

    const baseMap = new Map<string, any>();
    const targetMap = new Map<string, any>();
    baseIssues.forEach((i) => baseMap.set(issueKey(i), i));
    targetIssues.forEach((i) => targetMap.set(issueKey(i), i));

    const resolved: any[] = [];
    const introduced: any[] = [];
    const remaining: any[] = [];

    baseMap.forEach((issue, key) => {
      if (!targetMap.has(key)) resolved.push(issue);
      else remaining.push(issue);
    });
    targetMap.forEach((issue, key) => {
      if (!baseMap.has(key)) introduced.push(issue);
    });

    const scoreDelta =
      Math.round((review2.code_health_score ?? 0) - (review1.code_health_score ?? 0));
    const issueDelta =
      (review2.total_issues ?? targetIssues.length) -
      (review1.total_issues ?? baseIssues.length);
    const highCritDelta =
      ((review2.critical_issues || 0) + (review2.high_issues || 0)) -
      ((review1.critical_issues || 0) + (review1.high_issues || 0));

    return { resolved, introduced, remaining, scoreDelta, issueDelta, highCritDelta };
  }, [review1, review2]);

  const sameSelection = Boolean(id1 && id2 && id1 === id2);

  return (
    <div className="w-full py-2">
      <Link
        href="/reviews"
        className="inline-flex items-center gap-1.5 text-sm text-cf-muted hover:text-cf-ink mb-5 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Reviews
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cf-accent/12 text-cf-accent flex items-center justify-center shrink-0">
            <GitCompare className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-cf-ink">Compare Reviews</h1>
            <p className="text-xs text-cf-muted mt-0.5">
              Track health score deltas, resolved findings, and new regressions between two runs
            </p>
          </div>
        </div>
      </div>

      {!loadingList && reviews.length < 2 ? (
        <div className="surface-card p-10 text-center">
          <GitCompare className="w-10 h-10 text-cf-subtle mx-auto mb-3" />
          <h2 className="text-base font-semibold text-cf-ink mb-1">
            Run at least two reviews to compare
          </h2>
          <p className="text-sm text-cf-muted max-w-md mx-auto mb-5">
            Once you have a baseline review and a follow-up review, pick them here to see exactly what improved or regressed.
          </p>
          <Link href="/projects/new" className="btn-primary text-sm inline-flex items-center gap-2">
            <Plus className="w-4 h-4" />
            New Review
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-cf-subtle mb-1.5">
                Baseline (Before)
              </label>
              <select
                value={id1}
                onChange={(e) => loadReview(e.target.value, setId1, setReview1)}
                className="w-full bg-cf-surface border border-cf-line rounded-xl px-4 py-3 text-sm text-cf-ink focus:outline-none focus:border-cf-accent"
              >
                <option value="">Select baseline review...</option>
                {reviews.map((r) => (
                  <option key={r.id} value={String(r.id)}>
                    {r.title || `Review #${r.id}`} — {Math.round(r.score || 0)}/100 ({r.issues || 0} issue{r.issues === 1 ? "" : "s"})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-cf-subtle mb-1.5">
                Target (After)
              </label>
              <select
                value={id2}
                onChange={(e) => loadReview(e.target.value, setId2, setReview2)}
                className="w-full bg-cf-surface border border-cf-line rounded-xl px-4 py-3 text-sm text-cf-ink focus:outline-none focus:border-cf-accent"
              >
                <option value="">Select target review...</option>
                {reviews.map((r) => (
                  <option key={r.id} value={String(r.id)}>
                    {r.title || `Review #${r.id}`} — {Math.round(r.score || 0)}/100 ({r.issues || 0} issue{r.issues === 1 ? "" : "s"})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {sameSelection && (
            <div className="mb-6 p-3.5 rounded-xl bg-cf-warn/10 border border-cf-warn/30 text-xs text-cf-warn">
              You selected the same review in both slots. Choose two different reviews to see a meaningful diff.
            </div>
          )}

          {loadingPair && (
            <div className="surface-card p-10 text-center text-sm text-cf-muted">
              Loading review details...
            </div>
          )}

          {!loadingPair && review1 && review2 && diff && (
            <div className="space-y-6">
              {/* Delta Summary Banner */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid grid-cols-1 sm:grid-cols-3 gap-4"
              >
                <div className="surface-card p-5">
                  <p className="text-xs text-cf-subtle mb-1">Health Score Delta</p>
                  <div className="flex items-center gap-2">
                    {diff.scoreDelta > 0 ? (
                      <TrendingUp className="w-5 h-5 text-cf-ok" />
                    ) : diff.scoreDelta < 0 ? (
                      <TrendingDown className="w-5 h-5 text-cf-err" />
                    ) : (
                      <Minus className="w-5 h-5 text-cf-muted" />
                    )}
                    <span
                      className={`text-2xl font-bold font-mono ${
                        diff.scoreDelta > 0
                          ? "text-cf-ok"
                          : diff.scoreDelta < 0
                          ? "text-cf-err"
                          : "text-cf-ink"
                      }`}
                    >
                      {diff.scoreDelta > 0 ? `+${diff.scoreDelta}` : diff.scoreDelta} pts
                    </span>
                  </div>
                </div>

                <div className="surface-card p-5">
                  <p className="text-xs text-cf-subtle mb-1">Total Findings Delta</p>
                  <p
                    className={`text-2xl font-bold font-mono ${
                      diff.issueDelta < 0
                        ? "text-cf-ok"
                        : diff.issueDelta > 0
                        ? "text-cf-err"
                        : "text-cf-ink"
                    }`}
                  >
                    {diff.issueDelta > 0 ? `+${diff.issueDelta}` : diff.issueDelta}
                  </p>
                  <p className="text-[11px] text-cf-muted mt-0.5">
                    {diff.resolved.length} resolved · {diff.introduced.length} new
                  </p>
                </div>

                <div className="surface-card p-5">
                  <p className="text-xs text-cf-subtle mb-1">Critical &amp; High Delta</p>
                  <p
                    className={`text-2xl font-bold font-mono ${
                      diff.highCritDelta < 0
                        ? "text-cf-ok"
                        : diff.highCritDelta > 0
                        ? "text-cf-err"
                        : "text-cf-ink"
                    }`}
                  >
                    {diff.highCritDelta > 0 ? `+${diff.highCritDelta}` : diff.highCritDelta}
                  </p>
                  <p className="text-[11px] text-cf-muted mt-0.5">
                    Severity impact change
                  </p>
                </div>
              </motion.div>

              {/* Side-by-Side Overview Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { label: "Baseline", data: review1 },
                  { label: "Target", data: review2 },
                ].map(({ label, data }) => {
                  const score = Math.round(data.code_health_score ?? 0);
                  return (
                    <div key={label} className="surface-card p-5 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[10px] font-mono uppercase tracking-wider text-cf-accent font-semibold">
                            {label}
                          </p>
                          <h3 className="text-base font-bold text-cf-ink truncate mt-0.5">
                            {data.title || `Review #${data.review_id}`}
                          </h3>
                        </div>
                        <span
                          className={`text-2xl font-bold font-mono shrink-0 ${
                            score >= 85
                              ? "text-cf-ok"
                              : score >= 65
                              ? "text-cf-warn"
                              : "text-cf-err"
                          }`}
                        >
                          {score}
                          <span className="text-xs text-cf-subtle font-normal">/100</span>
                        </span>
                      </div>

                      <div className="grid grid-cols-4 gap-2 pt-3 border-t border-cf-line text-center">
                        <div>
                          <p className="text-sm font-bold text-cf-ink">{data.total_issues ?? 0}</p>
                          <p className="text-[10px] text-cf-subtle">Total</p>
                        </div>
                        <div>
                          <p className="text-sm font-bold text-cf-err">{data.critical_issues ?? 0}</p>
                          <p className="text-[10px] text-cf-subtle">Critical</p>
                        </div>
                        <div>
                          <p className="text-sm font-bold text-cf-warn">{data.high_issues ?? 0}</p>
                          <p className="text-[10px] text-cf-subtle">High</p>
                        </div>
                        <div>
                          <p className="text-sm font-bold text-cf-ink">{data.coverage ?? 0}%</p>
                          <p className="text-[10px] text-cf-subtle">Coverage</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-cf-line text-xs">
                        <span className="font-mono text-cf-subtle inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {formatSeconds(data.processing_time_ms)}
                        </span>
                        <Link
                          href={`/reviews/${data.review_id}`}
                          className="text-cf-accent hover:underline font-semibold inline-flex items-center gap-1"
                        >
                          Open report
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Findings Diff */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="surface-card p-5">
                  <h3 className="text-sm font-bold text-cf-ok flex items-center gap-2 mb-3">
                    <CheckCircle2 className="w-4 h-4" />
                    Resolved ({diff.resolved.length})
                  </h3>
                  {diff.resolved.length === 0 ? (
                    <p className="text-xs text-cf-subtle">No issues resolved between these runs.</p>
                  ) : (
                    <div className="space-y-2">
                      {diff.resolved.map((i, idx) => (
                        <div key={idx} className="p-2.5 rounded-xl bg-cf-ok/[0.08] border border-cf-ok/25 text-xs">
                          <p className="font-semibold text-cf-ink">{i.title}</p>
                          <p className="font-mono text-[10px] text-cf-muted mt-0.5 uppercase">
                            {i.severity}{i.cwe_reference ? ` · ${i.cwe_reference}` : ""}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="surface-card p-5">
                  <h3 className="text-sm font-bold text-cf-err flex items-center gap-2 mb-3">
                    <AlertTriangle className="w-4 h-4" />
                    New ({diff.introduced.length})
                  </h3>
                  {diff.introduced.length === 0 ? (
                    <p className="text-xs text-cf-subtle">No new findings introduced in Target.</p>
                  ) : (
                    <div className="space-y-2">
                      {diff.introduced.map((i, idx) => (
                        <div key={idx} className="p-2.5 rounded-xl bg-cf-err/[0.08] border border-cf-err/25 text-xs">
                          <p className="font-semibold text-cf-ink">{i.title}</p>
                          <p className="font-mono text-[10px] text-cf-muted mt-0.5 uppercase">
                            {i.severity}{i.cwe_reference ? ` · ${i.cwe_reference}` : ""}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="surface-card p-5">
                  <h3 className="text-sm font-bold text-cf-warn flex items-center gap-2 mb-3">
                    <Minus className="w-4 h-4" />
                    Still Present ({diff.remaining.length})
                  </h3>
                  {diff.remaining.length === 0 ? (
                    <p className="text-xs text-cf-subtle">No overlapping findings.</p>
                  ) : (
                    <div className="space-y-2">
                      {diff.remaining.map((i, idx) => (
                        <div key={idx} className="p-2.5 rounded-xl bg-cf-warn/[0.08] border border-cf-warn/25 text-xs">
                          <p className="font-semibold text-cf-ink">{i.title}</p>
                          <p className="font-mono text-[10px] text-cf-muted mt-0.5 uppercase">
                            {i.severity}{i.cwe_reference ? ` · ${i.cwe_reference}` : ""}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {!loadingPair && (!review1 || !review2) && (
            <div className="surface-card text-center py-14 px-4">
              <GitCompare className="w-10 h-10 text-cf-subtle mx-auto mb-3" />
              <p className="text-sm text-cf-muted">
                Select both a <strong>Baseline</strong> and a <strong>Target</strong> review above to compare their scores and findings.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
