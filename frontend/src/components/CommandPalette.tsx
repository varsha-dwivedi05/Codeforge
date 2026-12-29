"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  LayoutDashboard,
  FolderKanban,
  ClipboardCheck,
  BarChart3,
  Users,
  Settings,
  Plus,
  ArrowRight,
  GitBranch,
  GitCompare,
} from "lucide-react";
import { api } from "@/lib/api";

interface PaletteItem {
  id: string;
  label: string;
  sublabel?: string;
  href: string;
  group: "Quick Actions" | "Navigate" | "Recent Reviews";
  icon: any;
}

const staticItems: PaletteItem[] = [
  { id: "new", label: "New Code / PR Review", sublabel: "Paste code, upload files, or scan GitHub", href: "/projects/new", group: "Quick Actions", icon: Plus },
  { id: "gh", label: "Scan GitHub Repo or PR", sublabel: "Analyze changed hunks with diff parsing", href: "/projects/new?tab=github", group: "Quick Actions", icon: GitBranch },
  { id: "overview", label: "Overview", href: "/dashboard", group: "Navigate", icon: LayoutDashboard },
  { id: "projects", label: "Projects", href: "/projects", group: "Navigate", icon: FolderKanban },
  { id: "reviews", label: "Review History", href: "/reviews", group: "Navigate", icon: ClipboardCheck },
  { id: "compare", label: "Compare Reviews", sublabel: "Side-by-side health score comparison", href: "/compare", group: "Navigate", icon: GitCompare },
  { id: "telemetry", label: "AI Telemetry & Insights", href: "/insights", group: "Navigate", icon: BarChart3 },
  { id: "team", label: "Team & Collaborators", href: "/team", group: "Navigate", icon: Users },
  { id: "settings", label: "Settings & Appearance", href: "/settings", group: "Navigate", icon: Settings },
];

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [recentItems, setRecentItems] = useState<PaletteItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActiveIndex(0);
    api
      .getReviews(1, 6)
      .then((data) => {
        const mapped: PaletteItem[] = (data.items || []).map((r: any) => ({
          id: `rev-${r.id}`,
          label: r.title || `Review #${r.id}`,
          sublabel: `Score ${Math.round(r.score || 0)}/100 · ${r.issues || 0} findings`,
          href: `/reviews/${r.id}`,
          group: "Recent Reviews",
          icon: ClipboardCheck,
        }));
        setRecentItems(mapped);
      })
      .catch(() => {});
  }, [open]);

  const allItems = [...staticItems, ...recentItems];
  const filtered = allItems.filter((item) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      item.label.toLowerCase().includes(q) ||
      (item.sublabel || "").toLowerCase().includes(q) ||
      item.group.toLowerCase().includes(q)
    );
  });

  const handleSelect = (item: PaletteItem) => {
    onClose();
    router.push(item.href);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
      }
      if (e.key === "Enter" && filtered[activeIndex]) {
        e.preventDefault();
        handleSelect(filtered[activeIndex]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, filtered, activeIndex]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] flex items-start justify-center pt-[14vh] px-4"
        >
          <div className="fixed inset-0 bg-cf-ink/35 dark:bg-black/65 backdrop-blur-[3px]" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="relative z-10 w-full max-w-lg rounded-2xl border border-cf-line bg-cf-surface shadow-[var(--shadow-elevated)] overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-cf-line bg-cf-inset/70">
              <Search className="w-4 h-4 text-cf-subtle shrink-0" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                placeholder="Jump to a review, project, or command..."
                className="flex-1 bg-transparent text-sm text-cf-ink placeholder-cf-subtle focus:outline-none"
              />
              <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cf-surface border border-cf-line text-cf-muted">
                ESC
              </kbd>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <p className="py-10 text-center text-xs text-cf-subtle">
                  No matching commands or reviews.
                </p>
              ) : (
                filtered.map((item, idx) => {
                  const active = idx === activeIndex;
                  const showGroup = idx === 0 || filtered[idx - 1].group !== item.group;
                  return (
                    <div key={item.id}>
                      {showGroup && (
                        <p className="px-2.5 pt-2 pb-1 text-[10px] font-mono uppercase tracking-wider text-cf-subtle">
                          {item.group}
                        </p>
                      )}
                      <button
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => handleSelect(item)}
                        className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-left transition-colors ${
                          active ? "bg-cf-elevated text-cf-ink" : "text-cf-muted"
                        }`}
                      >
                        <item.icon
                          className={`w-4 h-4 shrink-0 ${
                            active ? "text-cf-accent" : "text-cf-subtle"
                          }`}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{item.label}</p>
                          {item.sublabel && (
                            <p className="text-[11px] font-mono text-cf-subtle truncate">
                              {item.sublabel}
                            </p>
                          )}
                        </div>
                        {active && <ArrowRight className="w-3.5 h-3.5 text-cf-accent shrink-0" />}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
