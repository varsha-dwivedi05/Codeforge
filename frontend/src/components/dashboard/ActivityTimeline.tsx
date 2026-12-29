"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Clock, FileCode2, AlertTriangle } from "lucide-react";

interface ActivityItem {
  id: number;
  message: string;
  time: string;
  score: number;
  critical: number;
}

export function ActivityTimeline({ items = [] }: { items?: ActivityItem[] }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3, duration: 0.4 }}
      className="p-5 rounded-xl border border-cf-line bg-cf-surface h-full"
    >
      <div className="flex items-center gap-2 mb-4">
        <Clock className="w-4 h-4 text-cf-muted" />
        <h3 className="text-sm font-semibold text-cf-ink">Recent Activity</h3>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-cf-muted py-8 text-center">
          No activity yet. Submit code to get started.
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((activity) => (
            <Link
              key={activity.id}
              href={`/reviews/${activity.id}`}
              className="flex items-start gap-3 hover:bg-cf-elevated/60 p-1.5 -mx-1.5 rounded-lg transition-colors"
            >
              {activity.critical > 0 ? (
                <AlertTriangle className="w-4 h-4 text-cf-err shrink-0 mt-0.5" />
              ) : (
                <FileCode2 className="w-4 h-4 text-cf-accent shrink-0 mt-0.5" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm text-cf-ink truncate">{activity.message}</p>
                <p className="text-xs text-cf-muted mt-0.5">
                  {activity.time ? new Date(activity.time).toLocaleString() : ""}
                </p>
              </div>
              <span
                className={`text-sm font-semibold shrink-0 ${
                  activity.score >= 70 ? "text-cf-ok" : "text-cf-warn"
                }`}
              >
                {activity.score}
              </span>
            </Link>
          ))}
        </div>
      )}
    </motion.div>
  );
}
