"use client";

import { motion } from "framer-motion";
import { FileCode2, Plus } from "lucide-react";
import Link from "next/link";

export function EmptyReviewState() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col items-center justify-center py-20 px-4 text-center"
    >
      <div className="w-16 h-16 rounded-2xl bg-cf-accent/15 border border-cf-accent/30 flex items-center justify-center mb-6">
        <FileCode2 className="w-8 h-8 text-cf-accent" />
      </div>
      <h3 className="text-lg font-semibold mb-2">No reviews yet</h3>
      <p className="text-[var(--text-secondary)] max-w-sm mb-8 text-sm leading-relaxed">
        Submit your first code review and let four AI agents help you find
        issues before production.
      </p>
      <Link
        href="/projects/new"
        className="btn-primary flex items-center gap-2 text-sm"
      >
        <Plus className="w-4 h-4" />
        Start Your First Review
      </Link>
    </motion.div>
  );
}