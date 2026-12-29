"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Search, ArrowRight } from "lucide-react";
import { ReviewStatusBadge } from "./ReviewStatusBadge";

interface ReviewRow {
  id: number | string;
  projectName: string;
  language?: string;
  healthScore: number;
  issueCount: number;
  coverage: number;
  status: any;
  date: string;
}

export function RecentReviewsTable({ reviews = [] }: { reviews?: ReviewRow[] }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const filtered = reviews.filter((review) => {
    const matchesSearch = review.projectName.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || review.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.45, duration: 0.4 }}
      className="rounded-xl border border-cf-line bg-cf-surface overflow-hidden"
    >
      <div className="p-5 border-b border-cf-line">
        <h3 className="text-sm font-semibold text-cf-ink mb-3">Recent reviews</h3>
        <div className="flex gap-2 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-cf-muted" />
            <input
              type="text"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-cf-elevated border border-cf-line rounded-lg py-2 pl-9 pr-3 text-xs text-cf-ink placeholder-cf-muted focus:outline-none focus:border-cf-accent-light/40"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-cf-elevated border border-cf-line rounded-lg px-3 py-2 text-xs text-cf-muted focus:outline-none"
          >
            <option value="all">All statuses</option>
            <option value="completed">Complete</option>
            <option value="partial">Partial</option>
            <option value="failed">Failed</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 text-center text-sm text-cf-muted">
          No reviews match your filter.
        </div>
      ) : (
        <>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-xs text-cf-muted border-b border-cf-line">
                  <th className="px-5 py-3 font-medium">Review</th>
                  <th className="px-5 py-3 font-medium">Health</th>
                  <th className="px-5 py-3 font-medium">Issues</th>
                  <th className="px-5 py-3 font-medium">Coverage</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((review) => (
                  <tr
                    key={review.id}
                    className="text-sm border-b border-cf-line hover:bg-cf-elevated/50 transition-colors"
                  >
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-cf-ink">{review.projectName}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={
                          review.healthScore >= 80
                            ? "text-cf-accent"
                            : review.healthScore >= 60
                            ? "text-cf-warn"
                            : "text-cf-err"
                        }
                      >
                        {review.healthScore}/100
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-cf-muted">{review.issueCount}</td>
                    <td className="px-5 py-3.5 text-cf-muted">{review.coverage}%</td>
                    <td className="px-5 py-3.5">
                      <ReviewStatusBadge status={review.status} />
                    </td>
                    <td className="px-5 py-3.5 text-cf-muted text-xs">{review.date}</td>
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/reviews/${review.id}`}
                        className="text-cf-accent hover:underline text-xs flex items-center gap-1"
                      >
                        View <ArrowRight className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden divide-y divide-cf-line">
            {filtered.map((review) => (
              <Link key={review.id} href={`/reviews/${review.id}`} className="block p-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="font-medium text-cf-ink text-sm">{review.projectName}</p>
                  <ReviewStatusBadge status={review.status} />
                </div>
                <div className="flex items-center gap-4 text-xs text-cf-muted">
                  <span>{review.healthScore}/100</span>
                  <span>{review.issueCount} issues</span>
                  <span>{review.coverage}%</span>
                  <span>{review.date}</span>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </motion.div>
  );
}
