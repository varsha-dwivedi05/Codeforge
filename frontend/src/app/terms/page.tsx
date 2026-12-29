"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export default function TermsPage() {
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
              Terms of Service
            </p>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-[-0.03em] mb-4">
              Simple, honest <span className="gradient-text">terms of use.</span>
            </h1>
            <p className="text-base text-cf-muted leading-relaxed">
              Clear expectations for using CodeForge as an assistive code-review platform and portfolio project.
            </p>
          </motion.div>
        </div>
      </section>

      <main className="py-16 px-4 sm:px-8 lg:px-12 border-t border-cf-line">
        <div className="max-w-3xl mx-auto space-y-10 text-sm sm:text-[15px] text-cf-muted leading-relaxed">
          <section>
            <h2 className="text-lg font-bold text-cf-ink mb-2.5">1. Assistive Analysis Tool</h2>
            <p>
              CodeForge analyzes submitted code snippets, uploaded files, public GitHub repositories, and pull request diffs across security, performance, quality, and logic categories. It is strictly an{" "}
              <strong className="text-cf-ink">assistive review tool</strong> and does not guarantee that any codebase is secure, bug-free, compliant, or production-ready.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-cf-ink mb-2.5">2. Account Responsibility</h2>
            <p>
              Provide accurate account information, keep your login credentials confidential, and do not attempt to access other users&apos; projects, reviews, or API tokens.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-cf-ink mb-2.5">3. Ownership &amp; Submitted Code</h2>
            <p>
              You retain all ownership rights to code you submit. You grant CodeForge permission to store, parse, mask, and transmit redacted excerpts solely to execute your requested review and display your workspace history. Only submit code you own or have authorization to inspect.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-cf-ink mb-2.5">4. External AI Processing</h2>
            <p>
              Automated reviews route redacted code through external model providers configured by the deployment (such as Google Gemini, Groq, or OpenRouter). Each provider&apos;s own terms apply to that processing. Do not submit confidential, proprietary, or regulated code through unpaid API tiers. See our{" "}
              <Link href="/privacy" className="text-cf-accent hover:underline">
                Privacy Policy
              </Link>{" "}
              for details.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-cf-ink mb-2.5">5. Acceptable Use</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Do not submit malware, live production secrets, or personal customer data.</li>
              <li>Do not attempt to bypass authentication, membership checks, or rate limits.</li>
              <li>Do not scrape, disrupt, or abuse the backend or external GitHub/AI quotas.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold text-cf-ink mb-2.5">6. Human Review of Suggested Fixes</h2>
            <p>
              Findings may contain false positives or miss real vulnerabilities. Even where Python suggested fixes pass{" "}
              <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-cf-elevated text-cf-ink">ast.parse</code> syntax checks, they are not automatically guaranteed to be functionally or securely correct. Always review, test, and verify patches before merging.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-cf-ink mb-2.5">7. Availability &amp; Warranty Disclaimer</h2>
            <p>
              CodeForge is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo; for demonstration and educational use. Availability depends on upstream hosting, GitHub API limits, and external AI provider uptime. To the extent permitted by law, CodeForge disclaims warranties and liability for indirect or consequential damages resulting from reliance on automated review output.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-cf-ink mb-2.5">8. Updates</h2>
            <p>
              These terms may be updated as the project evolves. Continued use after updates indicates acceptance of the revised terms. Learn more about how reviews work on the{" "}
              <Link href="/trust" className="text-cf-accent hover:underline">
                Methodology &amp; Trust
              </Link>{" "}
              page.
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
