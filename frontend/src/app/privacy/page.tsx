"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Lock, Eye, Database, Shield, KeyRound, Trash2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

const summaryCards = [
  {
    icon: Eye,
    title: "Minimal Account Data",
    desc: "We collect only what the app needs: your name, email, bcrypt-hashed password, and the code/diffs you submit for review.",
  },
  {
    icon: KeyRound,
    title: "Pre-Analysis Redaction",
    desc: "Common API key and credential patterns are masked before code is sent to external AI providers and reported safely as CWE-798.",
  },
  {
    icon: Database,
    title: "Stored Until Deleted",
    desc: "Submitted code, findings, and scores remain in your workspace history so you can inspect or re-run reviews until you delete them.",
  },
  {
    icon: Shield,
    title: "Auth & Access Controls",
    desc: "Protected API endpoints require JWT tokens and enforce project and review membership isolation.",
  },
  {
    icon: Lock,
    title: "External AI Disclosure",
    desc: "When AI analysis runs, redacted code snippets are sent to configured external model providers (Google Gemini, Groq, or OpenRouter).",
  },
  {
    icon: Trash2,
    title: "Self-Hostable Control",
    desc: "When self-hosted, your database, tokens, and provider API keys remain entirely inside your own environment.",
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-cf-canvas text-cf-ink overflow-x-hidden">
      <Navbar />

      <section className="pt-32 pb-14 px-4 sm:px-8 lg:px-12 bg-pearl-aurora">
        <div className="max-w-[1520px] mx-auto">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-cf-accent hover:opacity-80 transition-opacity mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="max-w-3xl"
          >
            <p className="text-xs font-mono uppercase tracking-[0.14em] text-cf-accent font-semibold mb-3">
              Privacy Policy
            </p>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-[-0.03em] mb-4">
              How your code &amp; data are <span className="gradient-text">actually handled.</span>
            </h1>
            <p className="text-base text-cf-muted leading-relaxed">
              Written plainly to match how CodeForge operates today as a portfolio and demonstration code-review platform.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-14 px-4 sm:px-8 lg:px-12 border-t border-cf-line bg-cf-surface/35">
        <div className="max-w-[1520px] mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {summaryCards.map((card) => (
            <div key={card.title} className="surface-card p-6">
              <div className="w-10 h-10 rounded-xl bg-cf-accent/12 text-cf-accent flex items-center justify-center mb-4">
                <card.icon className="w-5 h-5" />
              </div>
              <h2 className="text-sm font-bold text-cf-ink mb-1.5">{card.title}</h2>
              <p className="text-xs text-cf-muted leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <main className="py-16 px-4 sm:px-8 lg:px-12 border-t border-cf-line">
        <div className="max-w-3xl mx-auto space-y-10 text-sm sm:text-[15px] text-cf-muted leading-relaxed">
          <div className="p-4 rounded-xl border border-cf-warn/30 bg-cf-warn/[0.08] text-cf-ink text-xs sm:text-sm">
            <strong>Important notice:</strong> CodeForge is a portfolio demonstration project. Do not submit confidential, proprietary, customer, or production-secret code to a hosted demo instance.
          </div>

          <section>
            <h2 className="text-lg font-bold text-cf-ink mb-2.5">1. Information Collected</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-cf-ink">Account details:</strong> full name, email address, bcrypt password hash, verification status, and role.
              </li>
              <li>
                <strong className="text-cf-ink">Review inputs &amp; outputs:</strong> submitted source code, uploaded files, fetched public GitHub files or PR diffs, optional developer intent, findings, suggested fixes, health scores, and agent telemetry metadata.
              </li>
              <li>
                <strong className="text-cf-ink">Browser preferences:</strong> local storage entries for authentication session state and your chosen Pearl Light or Obsidian Dark theme.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold text-cf-ink mb-2.5">2. How Submitted Code Is Processed</h2>
            <p className="mb-3">When you run a review, CodeForge executes this sequence:</p>
            <ol className="list-decimal pl-5 space-y-1.5">
              <li>Receives your snippet, uploaded files, or read-only public GitHub content.</li>
              <li>Runs pattern-based secret detection to mask detected credentials before external calls.</li>
              <li>Sends the redacted code and relevant context to configured external AI providers to generate specialist findings and Critic verification.</li>
              <li>Runs local static rules, deduplicates results, checks Python fix syntax via <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-cf-elevated text-cf-ink">ast.parse</code>, and saves the report to your history.</li>
            </ol>
          </section>

          <section>
            <h2 className="text-lg font-bold text-cf-ink mb-2.5">3. Third-Party AI Providers</h2>
            <p>
              CodeForge uses a multi-provider failover router configured by the deployment operator, currently supporting{" "}
              <strong className="text-cf-ink">Google Gemini</strong>,{" "}
              <strong className="text-cf-ink">Groq</strong>, and{" "}
              <strong className="text-cf-ink">OpenRouter</strong>. When free or unpaid provider tiers are configured, those providers may retain or process prompts and outputs under their own terms. Review the applicable provider policies before analyzing sensitive repositories.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-cf-ink mb-2.5">4. Secret Detection Limits</h2>
            <p>
              Secret redaction covers common token and credential patterns, but no regex scanner can guarantee 100% detection. Always strip real credentials before submitting code. If a secret is pasted accidentally, revoke or rotate it immediately.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-cf-ink mb-2.5">5. Storage &amp; Retention</h2>
            <p>
              Account records, projects, submitted code snapshots, and review reports are stored in the configured database (SQLite locally or PostgreSQL when deployed) so you can view history and re-run reviews. You can delete individual reviews directly from the workspace at any time.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-cf-ink mb-2.5">6. Safeguards &amp; Usage</h2>
            <p>
              We do not sell user data or use submitted code for advertising. Technical safeguards include bcrypt password hashing, JWT bearer authentication, project membership authorization checks, rate limiting on authentication routes, input validation, and HTML escaping on PDF exports. Because no web application is immune to every risk, avoid storing sensitive production data in any demo deployment.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-cf-ink mb-2.5">7. Self-Hosting &amp; Questions</h2>
            <p>
              Operators who self-host CodeForge control their own database, SMTP settings, and AI provider keys. For full architectural details and known limitations, see{" "}
              <Link href="/trust" className="text-cf-accent hover:underline">
                Methodology &amp; Trust
              </Link>
              .
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
