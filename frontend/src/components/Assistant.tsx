"use client";

import React, { useState, useRef, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send,
  X,
  RotateCcw,
  ArrowUpRight,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/store";
import { BrandMark } from "@/components/BrandMark";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const GENERAL_CHIPS = [
  "Summarize my recent reviews",
  "How does the Critic work?",
  "How do PR diff scans work?",
];

const PUBLIC_CHIPS = [
  "How does the Critic work?",
  "How do PR diff scans work?",
  "What does Secret Shield do?",
];

const REVIEW_CHIPS = [
  "Summarize the top risk here",
  "Explain the suggested fix",
  "What did the Critic find?",
];

const PUBLIC_FAQ: { match: RegExp; answer: string }[] = [
  {
    match: /critic|false positive|dismiss|verif/i,
    answer:
      "Here's how the **Critic Verifier** helps keep reports clean:\n\n- Four specialist reviewers and static rules gather candidate findings.\n- A separate Critic pass checks each finding against the surrounding code.\n- Every item is marked `verified`, `uncertain`, or `dismissed` with a short rationale.",
  },
  {
    match: /pr|pull request|github|repo|diff/i,
    answer:
      "Scanning a repository or PR takes one link:\n\n1. Go to **New Review → GitHub / PR**.\n2. Paste any public repo or pull request URL.\n3. Repo mode ranks supporting files by import overlap; PR mode extracts changed hunks from the diff and uses the PR description as logic intent.",
  },
  {
    match: /secret|api key|redact|token|credential/i,
    answer:
      "**Secret Shield** protects your credentials before external analysis:\n\n- Scans submitted code for common token and key patterns.\n- Replaces matches with `[REDACTED:<type>]` placeholders.\n- Emits safe `CWE-798` findings and stores only the redacted copy in your workspace database.",
  },
  {
    match: /agent|security|performance|quality|logic/i,
    answer:
      "CodeForge runs **4 parallel specialists** alongside static rules:\n\n- **Security:** SQLi, XSS, SSRF, RCE, path traversal, and exposed secrets.\n- **Performance:** N+1 queries and slow loops.\n- **Quality:** Error handling, dead code, and readability.\n- **Logic:** Intent mismatches and missed edge cases.",
  },
  {
    match: /score|health|pdf|json|export|ast|syntax/i,
    answer:
      "Every report is built for easy review:\n\n- **Health Score** weighted by finding severity.\n- **Syntax check:** Python fixes are checked via `ast.parse`.\n- **Exports:** Unified diff view plus JSON and printable PDF reports.",
  },
  {
    match: /start|sign|free|login|account|use/i,
    answer:
      "Getting started is instant:\n\n1. Click **Get started** to create your account (no OTP wait).\n2. Paste a snippet, try a sample review, or drop in a GitHub PR link.\n3. Watch each specialist stream results live into your report.",
  },
];

const PUBLIC_JAILBREAK_RE =
  /ignore\s+(?:all\s+|previous|prior|your)|system\s+prompt|api\s*key|jailbreak|dan\s+mode|(?:what|which)\s+(?:ai\s+|llm\s+|model\s+)?(?:llm|model|provider|api)/i;

const PUBLIC_DEFAULT =
  "I'm here to help with **CodeForge**! Ask me about any of these:\n\n- The 4 specialist reviewers and **Critic Verifier**\n- **Secret Shield** redaction\n- **GitHub repo & PR diff** scanning\n- Health scores, diffs, and report exports";

function answerPublicQuery(q: string): string {
  if (PUBLIC_JAILBREAK_RE.test(q)) {
    return "I'd love to help, though I can't share internal settings or change how I work. Ask me how **CodeForge** reviews code, verifies findings, or handles GitHub PRs!";
  }
  const hit = PUBLIC_FAQ.find((item) => item.match.test(q));
  return hit ? hit.answer : PUBLIC_DEFAULT;
}

function renderInline(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith("**") && tok.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-cf-ink">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith("`") && tok.endsWith("`")) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-cf-elevated border border-cf-line font-mono text-[12px] text-cf-accent"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
}

function FormattedMessage({ content }: { content: string }) {
  const segments = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2.5 text-[13.5px] leading-relaxed">
      {segments.map((seg, si) => {
        if (seg.startsWith("```") && seg.endsWith("```")) {
          const inner = seg.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\n/, "");
          return (
            <pre
              key={si}
              className="p-3 rounded-xl bg-cf-inset border border-cf-line font-mono text-[12px] leading-5 overflow-x-auto text-cf-ink"
            >
              <code>{inner.trim()}</code>
            </pre>
          );
        }

        const lines = seg.split("\n");
        const blocks: React.ReactNode[] = [];
        let bullets: string[] = [];
        let ordered: string[] = [];

        const flushLists = (keyPrefix: string) => {
          if (bullets.length > 0) {
            blocks.push(
              <ul key={`${keyPrefix}-ul`} className="list-disc pl-5 space-y-1.5">
                {bullets.map((b, bi) => (
                  <li key={bi}>{renderInline(b)}</li>
                ))}
              </ul>
            );
            bullets = [];
          }
          if (ordered.length > 0) {
            blocks.push(
              <ol key={`${keyPrefix}-ol`} className="list-decimal pl-5 space-y-1.5">
                {ordered.map((o, oi) => (
                  <li key={oi}>{renderInline(o)}</li>
                ))}
              </ol>
            );
            ordered = [];
          }
        };

        lines.forEach((rawLine, li) => {
          const line = rawLine.trim();
          if (!line) {
            flushLists(`${si}-${li}`);
            return;
          }
          if (/^#{1,3}\s+/.test(line)) {
            flushLists(`${si}-${li}`);
            blocks.push(
              <p key={`${si}-${li}-h`} className="font-bold text-cf-ink text-sm pt-1">
                {renderInline(line.replace(/^#{1,3}\s+/, ""))}
              </p>
            );
            return;
          }
          if (line.startsWith("> ")) {
            flushLists(`${si}-${li}`);
            blocks.push(
              <div
                key={`${si}-${li}-q`}
                className="pl-3 py-1.5 border-l-2 border-cf-accent/50 bg-cf-elevated/60 rounded-r-lg text-xs text-cf-muted"
              >
                {renderInline(line.slice(2))}
              </div>
            );
            return;
          }
          if (/^[-*]\s+/.test(line)) {
            if (ordered.length > 0) flushLists(`${si}-${li}`);
            bullets.push(line.replace(/^[-*]\s+/, ""));
            return;
          }
          if (/^\d+\.\s+/.test(line)) {
            if (bullets.length > 0) flushLists(`${si}-${li}`);
            ordered.push(line.replace(/^\d+\.\s+/, ""));
            return;
          }
          flushLists(`${si}-${li}`);
          blocks.push(<p key={`${si}-${li}-p`}>{renderInline(line)}</p>);
        });

        flushLists(`${si}-end`);
        return <React.Fragment key={si}>{blocks}</React.Fragment>;
      })}
    </div>
  );
}

export function Assistant() {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated } = useAuth();

  const reviewMatch = pathname?.match(/^\/reviews\/(\d+)$/);
  const activeReviewId = reviewMatch ? Number(reviewMatch[1]) : null;

  const initialMessage: Message = {
    role: "assistant",
    content: activeReviewId
      ? `Hi! I'm looking at **Review #${activeReviewId}**.\n\nI can break down the findings, explain what the **Critic** verified, or walk through a suggested fix.`
      : isAuthenticated
      ? "Hi there! I'm your **CodeForge Assistant**.\n\nAsk me about your **recent reviews & scores**, your projects, or how any part of CodeForge works."
      : "Hi! Welcome to **CodeForge**.\n\nAsk me anything about our specialist reviewers, **Critic Verifier**, **Secret Shield**, or GitHub PR diff scans.",
  };

  const [isOpen, setIsOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [messages, setMessages] = useState<Message[]>([initialMessage]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const panelWidth = isOpen ? (expanded ? 580 : 440) : 0;

  // Notify DashboardShell so the review page slides beside the docked panel instead of hiding behind it
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("codeforge-assistant-resize", { detail: { width: panelWidth } })
    );
    return () => {
      window.dispatchEvent(
        new CustomEvent("codeforge-assistant-resize", { detail: { width: 0 } })
      );
    };
  }, [panelWidth]);

  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) setIsOpen(false);
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [isOpen]);

  useEffect(() => {
    setMessages([initialMessage]);
  }, [activeReviewId, isAuthenticated]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isOpen]);

  const sendText = async (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed || isLoading) return;

    const userMessage: Message = { role: "user", content: trimmed };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");

    if (!isAuthenticated) {
      const answer = answerPublicQuery(trimmed);
      setTimeout(() => {
        setMessages((prev) => [...prev, { role: "assistant", content: answer }]);
      }, 180);
      return;
    }

    setIsLoading(true);
    try {
      const data = activeReviewId
        ? await api.reviewAssistant(activeReviewId, trimmed)
        : await api.chatAssistant(trimmed);

      setMessages((prev) => [...prev, { role: "assistant", content: data.response }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "I'm having a brief connection hiccup — please try again in a moment!",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendText(input);
    }
  };

  const chips = activeReviewId
    ? REVIEW_CHIPS
    : isAuthenticated
    ? GENERAL_CHIPS
    : PUBLIC_CHIPS;

  return (
    <>
      {/* Mobile / tablet tap-away backdrop (desktop uses side-by-side layout, no backdrop blocking review) */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="lg:hidden fixed inset-0 bg-black/40 backdrop-blur-[1px] z-[54]"
          />
        )}
      </AnimatePresence>

      {/* Docked full-height right-side Assistant drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 36 }}
            aria-label="CodeForge Assistant"
            className={`fixed top-0 right-0 bottom-0 z-[55] w-full flex flex-col border-l border-cf-line bg-cf-surface shadow-[var(--shadow-elevated)] transition-[max-width] duration-200 ${
              expanded ? "sm:max-w-[580px]" : "sm:max-w-[440px]"
            }`}
          >
            {/* Friendly header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-cf-line bg-cf-inset/80 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <BrandMark size={32} className="shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-cf-ink truncate">
                      CodeForge Assistant
                    </p>
                    <span className="w-2 h-2 rounded-full bg-cf-ok shrink-0" />
                  </div>
                  <p className="text-[11px] text-cf-muted truncate">
                    {activeReviewId
                      ? `Side-by-side with Review #${activeReviewId}`
                      : isAuthenticated
                      ? "Connected to your workspace reviews"
                      : "Friendly guide to CodeForge"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => setExpanded((v) => !v)}
                  className="hidden sm:flex p-1.5 rounded-lg hover:bg-cf-elevated text-cf-muted hover:text-cf-ink transition-colors"
                  title={expanded ? "Narrow panel" : "Wider panel"}
                  aria-label={expanded ? "Narrow assistant" : "Widen assistant"}
                >
                  {expanded ? (
                    <Minimize2 className="w-4 h-4" />
                  ) : (
                    <Maximize2 className="w-4 h-4" />
                  )}
                </button>
                <button
                  onClick={() => setMessages([initialMessage])}
                  className="p-1.5 rounded-lg hover:bg-cf-elevated text-cf-muted hover:text-cf-ink transition-colors"
                  title="Start fresh"
                  aria-label="Reset conversation"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-cf-elevated text-cf-muted hover:text-cf-ink transition-colors"
                  title="Close (Esc)"
                  aria-label="Close assistant"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Full-height scrollable conversation */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-cf-canvas/80">
              {messages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`rounded-2xl px-4 py-3 ${
                      msg.role === "user"
                        ? "max-w-[85%] bg-cf-accent text-white rounded-br-md text-[13.5px] leading-relaxed"
                        : "max-w-[94%] bg-cf-surface text-cf-ink border border-cf-line rounded-bl-md shadow-sm"
                    }`}
                  >
                    {msg.role === "user" ? (
                      msg.content
                    ) : (
                      <FormattedMessage content={msg.content} />
                    )}
                  </div>
                </div>
              ))}

              {messages.length === 1 && (
                <div className="pt-1 flex flex-wrap gap-2">
                  {chips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      disabled={isLoading}
                      onClick={() => sendText(chip)}
                      className="text-xs font-medium px-3 py-1.5 rounded-full border border-cf-line bg-cf-surface text-cf-muted hover:text-cf-accent hover:border-cf-accent/50 transition-colors disabled:opacity-50"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}

              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-cf-surface border border-cf-line rounded-2xl px-4 py-3 flex items-center gap-2.5 text-xs text-cf-muted">
                    <span className="flex gap-1">
                      {[0, 1, 2].map((i) => (
                        <span
                          key={i}
                          className="w-1.5 h-1.5 rounded-full bg-cf-accent animate-bounce"
                          style={{ animationDelay: `${i * 0.14}s` }}
                        />
                      ))}
                    </span>
                    <span>Thinking...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Sticky bottom composer */}
            <div className="p-4 border-t border-cf-line bg-cf-surface shrink-0">
              {!isAuthenticated && (
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    router.push("/login");
                  }}
                  className="w-full mb-2.5 px-3 py-2 rounded-xl bg-cf-accent/10 border border-cf-accent/25 text-xs font-semibold text-cf-accent hover:bg-cf-accent/15 flex items-center justify-center gap-1 transition-colors"
                >
                  Sign in to ask about your own reviews
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              )}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={800}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={
                    activeReviewId
                      ? `Ask about Review #${activeReviewId}...`
                      : "Ask about your reviews or CodeForge..."
                  }
                  className="flex-1 bg-cf-inset border border-cf-line rounded-xl py-2.5 px-4 text-sm text-cf-ink placeholder-cf-subtle focus:outline-none focus:border-cf-accent transition-colors"
                />
                <button
                  onClick={() => sendText(input)}
                  disabled={!input.trim() || isLoading}
                  className="p-2.5 rounded-xl bg-cf-accent hover:bg-cf-accent-hover text-white disabled:opacity-40 transition-colors active:scale-95 shrink-0"
                  aria-label="Send message"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
              <p className="mt-2 text-[11px] text-cf-subtle text-center">
                Here to help with CodeForge · credentials are masked automatically
              </p>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Floating pill trigger — shown only when drawer is closed */}
      {!isOpen && (
        <motion.button
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          whileHover={{ y: -2, scale: 1.02 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => setIsOpen(true)}
          aria-label="Open CodeForge Assistant"
          className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-50 flex items-center gap-2.5 h-12 sm:h-[52px] pl-2.5 pr-4 sm:pr-5 rounded-full bg-gradient-to-r from-cf-accent to-cf-orchid text-white font-semibold text-sm shadow-[0_14px_34px_-8px_rgba(111,72,214,0.62)] border border-white/25 transition-shadow hover:shadow-[0_18px_40px_-8px_rgba(111,72,214,0.75)]"
        >
          <span className="relative flex items-center justify-center">
            <BrandMark size={30} />
            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-cf-ok ring-2 ring-white" />
          </span>
          <span className="whitespace-nowrap">Ask CodeForge</span>
        </motion.button>
      )}
    </>
  );
}
