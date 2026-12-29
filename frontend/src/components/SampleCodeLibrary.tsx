"use client";

import { motion } from "framer-motion";
import { Shield, Zap, GitCompare, CheckCircle2, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";

export interface SampleReviewItem {
  id: string;
  name: string;
  description: string;
  icon: any;
  color: string;
  bg: string;
  language: string;
  intent?: string;
  code: string;
}

export const SAMPLE_REVIEWS: SampleReviewItem[] = [
  {
    id: "sql-injection",
    name: "SQL Injection Demo",
    description: "See Security Agent catch SQL injection",
    icon: Shield,
    color: "text-cf-err",
    bg: "bg-cf-err/12",
    language: "python",
    code: `def get_user(user_id):\n    query = "SELECT * FROM users WHERE id = " + user_id\n    db.execute(query)\n    return result`,
  },
  {
    id: "xss",
    name: "XSS Demo",
    description: "Cross-site scripting vulnerability",
    icon: Shield,
    color: "text-cf-warn",
    bg: "bg-cf-warn/12",
    language: "python",
    code: `from flask import Flask, request\n\napp = Flask(__name__)\n\n@app.route("/search")\ndef search():\n    query = request.args.get("q", "")\n    return f"<h1>Results for: {query}</h1>"`,
  },
  {
    id: "performance",
    name: "N+1 Query Demo",
    description: "Performance Agent finds slow loops",
    icon: Zap,
    color: "text-cf-accent",
    bg: "bg-cf-accent/12",
    language: "python",
    code: `def get_orders(users):\n    all_orders = []\n    for user in users:\n        orders = db.query("SELECT * FROM orders WHERE user_id = " + user.id)\n        all_orders.extend(orders)\n    return all_orders`,
  },
  {
    id: "logic",
    name: "Intent Mismatch Demo",
    description: "Logic Agent catches wrong implementation",
    icon: GitCompare,
    color: "text-cf-ok",
    bg: "bg-cf-ok/12",
    language: "python",
    intent: "Give a 10% discount only to premium users; regular users pay full price.",
    code: `# Intent: Give discount only to premium users\ndef calculate_price(price, user_type):\n    if user_type == "premium":\n        return price * 0.9\n    else:\n        return price * 0.9  # Same discount!`,
  },
  {
    id: "clean",
    name: "Clean Code Demo",
    description: "See what a clean score looks like",
    icon: CheckCircle2,
    color: "text-cf-info",
    bg: "bg-cf-info/12",
    language: "python",
    code: `def calculate_total(items):\n    total = 0\n    for item in items:\n        total += item.price\n    return total\n\ndef is_valid_email(email):\n    return "@" in email and "." in email`,
  },
];

export const QUICK_SAMPLE_REVIEW: SampleReviewItem = {
  id: "quick-sample",
  name: "Sample Review (SQLi + Secret)",
  description: "Tests SQL Injection & Secret Shield redaction",
  icon: Shield,
  color: "text-cf-err",
  bg: "bg-cf-err/12",
  language: "python",
  intent: "Fetch a user record safely by user_id without exposing credentials.",
  code: `def get_user(user_id):\n    query = "SELECT * FROM users WHERE id = " + user_id\n    db.execute(query)\n    return result\n\nAPI_KEY = "sk-1234567890abcdefghijklmnop"`,
};

export function SampleCodeLibrary() {
  const router = useRouter();

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {SAMPLE_REVIEWS.map((sample) => (
        <motion.button
          key={sample.id}
          onClick={() => router.push(`/projects/new?sample=${sample.id}`)}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.985 }}
          className="group p-4 rounded-xl border border-cf-line bg-cf-surface text-left hover:border-cf-accent/50 transition-all shadow-[var(--shadow-card)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className={`w-10 h-10 rounded-xl ${sample.bg} flex items-center justify-center shrink-0`}>
                <sample.icon className={`w-4 h-4 ${sample.color}`} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-cf-ink truncate">{sample.name}</p>
                <p className="text-xs text-cf-muted mt-0.5">{sample.description}</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-cf-subtle group-hover:text-cf-accent group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
          </div>
        </motion.button>
      ))}
    </div>
  );
}
