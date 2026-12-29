"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Menu,
  X,
  LayoutDashboard,
  FolderKanban,
  ClipboardCheck,
  BarChart3,
  Users,
  Settings,
  LogOut,
  Plus,
  GitCompare,
} from "lucide-react";
import { useAuth } from "@/lib/store";
import { BrandMark } from "@/components/BrandMark";

const navItems = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/reviews", label: "Reviews", icon: ClipboardCheck },
  { href: "/compare", label: "Compare", icon: GitCompare },
  { href: "/insights", label: "Telemetry", icon: BarChart3 },
  { href: "/team", label: "Team", icon: Users },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function MobileTopBar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const name = user?.full_name || "User";
  const initial = name.charAt(0).toUpperCase();

  const handleLogout = () => {
    logout();
    setOpen(false);
    router.replace("/");
  };

  return (
    <>
      <div className="lg:hidden fixed top-0 left-0 right-0 h-14 bg-cf-inset/95 backdrop-blur-md border-b border-cf-line z-40 flex items-center justify-between px-4">
        <Link href="/dashboard" className="flex items-center gap-2">
          <BrandMark size={28} />
          <span className="font-semibold text-cf-ink text-sm tracking-tight">
            CodeForge
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/projects/new"
            className="p-2 rounded-full bg-cf-accent/15 text-cf-accent border border-cf-accent/25"
            aria-label="New Review"
          >
            <Plus className="w-4 h-4" />
          </Link>
          <button
            onClick={() => setOpen(!open)}
            className="p-2 rounded-lg text-cf-muted hover:text-cf-ink transition-colors"
            aria-label="Toggle menu"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="lg:hidden fixed inset-0 z-50"
          >
            <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="absolute left-0 top-0 h-full w-[276px] bg-cf-inset border-r border-cf-line p-4 flex flex-col"
            >
              <div className="flex items-center gap-3 px-2 py-3 border-b border-cf-line mb-4">
                <BrandMark size={34} />
                <div>
                  <p className="font-semibold text-cf-ink">CodeForge</p>
                  <p className="text-[11px] text-cf-subtle">Review Workspace</p>
                </div>
              </div>

              <div className="flex-1">
                {navItems.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg mb-1 text-sm transition-colors ${
                        isActive
                          ? "text-cf-accent bg-cf-elevated font-medium border border-cf-line"
                          : "text-cf-muted hover:text-cf-ink"
                      }`}
                    >
                      <item.icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-cf-line flex items-center justify-between px-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-cf-elevated border border-cf-line flex items-center justify-center text-xs font-semibold text-cf-ink shrink-0">
                    {initial}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-cf-ink truncate">{name}</p>
                    <p className="text-xs text-cf-subtle">Sign out</p>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-lg text-cf-muted hover:text-cf-err hover:bg-cf-err/10"
                  aria-label="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
