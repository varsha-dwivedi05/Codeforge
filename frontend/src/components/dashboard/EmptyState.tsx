import { motion } from "framer-motion";
import { ClipboardCheck, FlaskConical, Upload } from "lucide-react";
import Link from "next/link";

export function EmptyState() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-20 px-4 text-center"
    >
      <div className="w-16 h-16 rounded-2xl bg-cf-elevated border border-cf-line flex items-center justify-center mb-5">
        <ClipboardCheck className="w-8 h-8 text-cf-accent" />
      </div>
      <h3 className="text-lg font-semibold text-cf-ink mb-2">
        Your workspace is ready
      </h3>
      <p className="text-sm text-cf-muted max-w-sm mb-8">
        Run your first review to see findings, health trends, and agent coverage.
      </p>
      <div className="flex gap-3 flex-wrap justify-center">
        <button className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-cf-line text-sm text-cf-muted hover:text-cf-ink transition-colors">
          <FlaskConical className="w-4 h-4" />
          Try a Sample Review
        </button>
        <Link
          href="/projects/new"
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-cf-accent text-white text-sm font-semibold hover:opacity-90 transition-opacity"
        >
          <Upload className="w-4 h-4" />
          Submit Code
        </Link>
      </div>
    </motion.div>
  );
}