"use client";

import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Copy, Minimize2, Maximize2 } from "lucide-react";
import { mockTerminalLogs } from "@/lib/mockData";

export function ReviewTerminal() {
  const [expanded, setExpanded] = useState(true);
  const [copied, setCopied] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current && expanded) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [expanded]);

  const handleCopy = () => {
    const text = mockTerminalLogs
      .map((log) => `[${log.timestamp}] ${log.message}`)
      .join("\n");
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const typeColors = {
    info: "text-cf-accent",
    success: "text-cf-accent",
    warning: "text-cf-warn",
    error: "text-cf-err",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4, duration: 0.4 }}
      className="rounded-xl border border-cf-line bg-cf-inset overflow-hidden"
    >
      {/* Terminal Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-cf-line">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-cf-err" />
          <div className="w-3 h-3 rounded-full bg-cf-warn" />
          <div className="w-3 h-3 rounded-full bg-cf-accent" />
          <span className="text-xs text-cf-muted ml-2 font-mono">LIVE REVIEW LOG</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-xs text-cf-accent">
            <span className="w-1.5 h-1.5 rounded-full bg-cf-accent animate-pulse" />
            STREAMING
          </span>
          <button
            onClick={handleCopy}
            className="p-1.5 rounded-lg text-cf-muted hover:text-cf-ink transition-colors"
            aria-label="Copy log"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setExpanded(!expanded)}
            className="p-1.5 rounded-lg text-cf-muted hover:text-cf-ink transition-colors"
            aria-label={expanded ? "Minimize" : "Expand"}
          >
            {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Terminal Content */}
      {expanded && (
        <div
          ref={scrollRef}
          className="p-4 font-mono text-xs space-y-1.5 max-h-48 overflow-y-auto"
        >
          {mockTerminalLogs.map((log, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05, duration: 0.2 }}
              className="flex items-start gap-2"
            >
              <span className="text-cf-accent shrink-0">$</span>
              <span className="text-cf-muted shrink-0">[{log.timestamp}]</span>
              <span className={`${typeColors[log.type]}`}>{log.message}</span>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}