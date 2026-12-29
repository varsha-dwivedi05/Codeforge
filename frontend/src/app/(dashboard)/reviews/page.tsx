"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { Search, ArrowRight, Clock, Code2 } from "lucide-react";
import { EmptyReviewState } from "@/components/EmptyState";
import { ReviewStatusBadge } from "@/components/dashboard/ReviewStatusBadge";
import { api } from "@/lib/api";

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<any[]>([]);
  const [filtered, setFiltered] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");

  useEffect(() => {
    api
      .getReviews(1, 50)
      .then((data) => {
        const items = data.items || [];
        setReviews(items);
        setFiltered(items);
      })
      .catch(() => {
        setReviews([]);
        setFiltered([]);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let result = [...reviews];

    if (search) {
      result = result.filter(
        (r) =>
          (r.title || `Review #${r.id}`).toLowerCase().includes(search.toLowerCase())
      );
    }

    if (statusFilter !== "all") {
      result = result.filter((r) => r.status === statusFilter);
    }

    if (severityFilter === "critical") {
      result = result.filter((r) => (r.critical_issues || 0) > 0);
    } else if (severityFilter === "high") {
      result = result.filter((r) => (r.high_issues || 0) > 0);
    }

    setFiltered(result);
  }, [search, statusFilter, severityFilter, reviews]);

  if (loading) {
    return (
      <div className="w-full px-4 py-20">
        <div className="flex justify-center">
          <div className="flex gap-2">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="w-3 h-3 rounded-full bg-cf-accent animate-bounce"
                style={{ animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full py-2">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <h1 className="text-3xl font-bold text-cf-ink">Review History</h1>
        <p className="text-cf-muted mt-1">
          {reviews.length} review{reviews.length !== 1 ? "s" : ""} total
        </p>
      </motion.div>

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-cf-muted" />
          <input
            type="text"
            placeholder="Search by title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-cf-elevated border border-cf-line rounded-xl py-3 pl-10 pr-4 text-sm text-cf-ink placeholder-cf-muted focus:outline-none focus:border-cf-accent/55"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-cf-elevated border border-cf-line rounded-xl px-4 py-3 text-sm text-cf-ink focus:outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="completed">Complete</option>
          <option value="partial">Partial</option>
          <option value="failed">Failed</option>
        </select>
        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="bg-cf-elevated border border-cf-line rounded-xl px-4 py-3 text-sm text-cf-ink focus:outline-none"
        >
          <option value="all">All Severity</option>
          <option value="critical">Has Critical</option>
          <option value="high">Has High</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyReviewState />
      ) : (
        <div className="space-y-3">
          {filtered.map((r: any, i: number) => (
            <motion.div
              key={r.id || i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.03 * i }}
            >
              <Link
                href={`/reviews/${r.id}`}
                className="block p-4 rounded-xl border border-cf-line bg-cf-surface hover:border-cf-accent/45 transition-all group"
              >
                <div className="flex items-center justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Code2 className="w-4 h-4 text-cf-accent shrink-0" />
                    <span className="font-medium text-cf-ink truncate">
                      {r.title || `Review #${r.id}`}
                    </span>
                  </div>
                  <ReviewStatusBadge status={(r.status as any) || "completed"} />
                </div>
                <div className="flex items-center gap-4 text-xs text-cf-muted flex-wrap">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {r.created_at
                      ? new Date(r.created_at).toLocaleDateString()
                      : "N/A"}
                  </span>
                  <span>{r.issues || 0} issues</span>
                  <span>{r.coverage || 0}% coverage</span>
                  <span
                    className={`font-semibold ${
                      (r.score || 0) >= 70
                        ? "text-cf-ok"
                        : "text-cf-warn"
                    }`}
                  >
                    {Math.round(r.score || 0)}/100
                  </span>
                  <ArrowRight className="w-3 h-3 text-cf-muted opacity-0 group-hover:opacity-100 transition-opacity ml-auto" />
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}