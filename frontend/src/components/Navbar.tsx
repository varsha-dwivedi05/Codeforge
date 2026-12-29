"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, LogOut, ArrowRight } from "lucide-react";
import { useAuth } from "@/lib/store";
import { BrandMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeToggle";

const links = [
  { name: "Reviewers", href: "/#reviewers" },
  { name: "How It Works", href: "/#how-it-works" },
  { name: "Platform", href: "/#platform" },
  { name: "Methodology", href: "/trust" },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const { isAuthenticated, user, logout } = useAuth();

  useEffect(() => {
    const handle = () => setScrolled(window.scrollY > 18);
    window.addEventListener("scroll", handle, { passive: true });
    return () => window.removeEventListener("scroll", handle);
  }, []);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 px-3 sm:px-6 pt-3 sm:pt-4 pointer-events-none">
      <nav
        className={`pointer-events-auto max-w-[1520px] mx-auto rounded-full border transition-all duration-200 px-4 sm:px-5 py-2 flex items-center justify-between gap-3 ${
          scrolled
            ? "bg-cf-surface/90 border-cf-strong/70 shadow-[var(--shadow-elevated)] backdrop-blur-xl"
            : "bg-cf-surface/72 border-cf-line/90 shadow-[var(--shadow-card)] backdrop-blur-xl"
        }`}
      >
        <Link href="/" className="flex items-center gap-2.5 pl-1 shrink-0 group">
          <motion.div whileHover={{ rotate: -5 }} whileTap={{ scale: 0.94 }}>
            <BrandMark size={30} />
          </motion.div>
          <span className="text-[16px] font-bold tracking-tight text-cf-ink">
            Code<span className="text-cf-accent">Forge</span>
          </span>
        </Link>

        {/* Center pill links */}
        <div className="hidden md:flex items-center gap-1 rounded-full bg-cf-elevated/70 p-1 border border-cf-line/70">
          {links.map((link) => {
            const isActive = link.href === pathname;
            const cls = `px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
              isActive
                ? "bg-cf-accent text-white shadow-sm"
                : "text-cf-muted hover:text-cf-ink hover:bg-cf-surface/80"
            }`;
            return (
              <Link key={link.href} href={link.href} className={cls}>
                {link.name}
              </Link>
            );
          })}
        </div>

        {/* Right controls */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <ThemeToggle compact />
          {isAuthenticated ? (
            <>
              <Link href="/dashboard" className="btn-primary text-xs py-2 px-4 inline-flex items-center gap-1.5">
                Workspace
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/settings"
                className="w-8 h-8 rounded-full bg-cf-elevated border border-cf-line flex items-center justify-center text-xs font-bold text-cf-accent hover:border-cf-accent/50 transition-colors"
                title={user?.full_name || "Profile"}
              >
                {user?.full_name?.charAt(0)?.toUpperCase() || "U"}
              </Link>
              <button
                onClick={logout}
                className="p-2 rounded-full text-cf-muted hover:text-cf-err hover:bg-cf-err/10 transition-colors"
                aria-label="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-xs font-semibold text-cf-muted hover:text-cf-ink transition-colors px-3 py-2"
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                className="btn-primary text-xs py-2 px-4 inline-flex items-center gap-1.5"
              >
                Get started
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </>
          )}
        </div>

        {/* Mobile actions */}
        <div className="flex md:hidden items-center gap-2">
          <ThemeToggle compact />
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="w-9 h-9 rounded-full border border-cf-line bg-cf-surface/90 flex items-center justify-center text-cf-ink"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="pointer-events-auto md:hidden max-w-[1520px] mx-auto mt-2 rounded-2xl border border-cf-line bg-cf-surface/95 backdrop-blur-xl shadow-[var(--shadow-elevated)] p-3 space-y-1"
          >
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="block px-3.5 py-2.5 rounded-xl text-sm font-medium text-cf-muted hover:text-cf-ink hover:bg-cf-elevated transition-colors"
              >
                {link.name}
              </Link>
            ))}
            <div className="pt-2 mt-2 border-t border-cf-line flex flex-col gap-2">
              {isAuthenticated ? (
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary text-sm text-center py-2.5"
                >
                  Open Workspace
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="btn-secondary text-sm text-center py-2.5"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setMobileOpen(false)}
                    className="btn-primary text-sm text-center py-2.5"
                  >
                    Get started
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
