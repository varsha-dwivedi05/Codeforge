"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  FolderKanban,
  ClipboardCheck,
  BarChart3,
  Users,
  Settings,
  BookOpen,
  ShieldCheck,
  ChevronLeft,
  LogOut,
  Plus,
  Search,
  Home,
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

const bottomItems = [
  { href: "/", label: "Home Page", icon: Home },
  { href: "/trust", label: "Methodology", icon: BookOpen },
  { href: "/privacy", label: "Privacy & Security", icon: ShieldCheck },
];

export function Sidebar({
  collapsed,
  onToggle,
  onOpenPalette,
}: {
  collapsed: boolean;
  onToggle: () => void;
  onOpenPalette?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const name = user?.full_name || "User";
  const initial = name.charAt(0).toUpperCase();
  const planLabel = user?.role
    ? `${user.role.charAt(0).toUpperCase()}${user.role.slice(1)} Plan`
    : "Free Plan";

  const handleLogout = () => {
    logout();
    router.replace("/");
  };

  return (
    <aside
      className={`hidden lg:flex flex-col fixed left-0 top-0 h-screen bg-cf-inset border-r border-cf-line z-40 transition-all duration-200 ${
        collapsed ? "w-[72px]" : "w-[252px]"
      }`}
    >
      {/* Brand */}
      <Link
        href="/dashboard"
        className="flex items-center gap-3 px-4 py-4 border-b border-cf-line"
      >
        <BrandMark size={34} className="shrink-0" />
        {!collapsed && (
          <div className="min-w-0">
            <p className="font-semibold text-cf-ink leading-tight tracking-tight text-[15px]">
              CodeForge
            </p>
            <p className="text-[11px] text-cf-subtle truncate">Review Workspace</p>
          </div>
        )}
      </Link>

      {/* Primary Action + Ctrl+K Search */}
      <div className="px-3 pt-4 pb-2 space-y-2">
        <Link
          href="/projects/new"
          className={`btn-primary flex items-center justify-center gap-2 text-xs ${
            collapsed ? "h-9 w-9 p-0 mx-auto" : "py-2 px-3"
          }`}
          title="New Review"
        >
          <Plus className="w-4 h-4 shrink-0" />
          {!collapsed && <span>New Review</span>}
        </Link>
        {onOpenPalette && (
          <button
            type="button"
            onClick={onOpenPalette}
            className={`w-full flex items-center gap-2 rounded-lg border border-cf-line bg-cf-canvas text-cf-muted hover:text-cf-ink hover:border-cf-strong transition-colors text-xs ${
              collapsed ? "h-8 w-8 mx-auto justify-center" : "px-2.5 py-1.5"
            }`}
            title="Quick jump (Ctrl+K)"
          >
            <Search className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && (
              <>
                <span className="flex-1 text-left">Jump to...</span>
                <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cf-surface border border-cf-line text-cf-subtle">
                  ⌘K
                </kbd>
              </>
            )}
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-2 overflow-y-auto px-2.5">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname?.startsWith(item.href + "/"));
          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              className={`relative flex items-center gap-3 px-3 py-2 mb-0.5 rounded-lg text-sm transition-colors ${
                isActive
                  ? "text-cf-ink font-medium"
                  : "text-cf-muted hover:text-cf-ink hover:bg-cf-elevated/60"
              } ${collapsed ? "justify-center" : ""}`}
            >
              {isActive && (
                <motion.span
                  layoutId="sidebar-active"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  className="absolute inset-0 rounded-lg bg-cf-elevated border border-cf-line"
                />
              )}
              {isActive && (
                <span className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-cf-accent" />
              )}
              <item.icon
                className={`relative z-10 w-4 h-4 shrink-0 ${isActive ? "text-cf-accent" : ""}`}
              />
              {!collapsed && <span className="relative z-10 truncate">{item.label}</span>}
            </Link>
          );
        })}

        <div className="my-3 border-t border-cf-line" />

        {bottomItems.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            title={collapsed ? item.label : undefined}
            className={`flex items-center gap-3 px-3 py-2 mb-0.5 rounded-lg text-xs text-cf-subtle hover:text-cf-ink hover:bg-cf-elevated/50 transition-colors ${
              collapsed ? "justify-center" : ""
            }`}
          >
            <item.icon className="w-4 h-4 shrink-0" />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </Link>
        ))}
      </nav>

      {/* User + Sign out */}
      <div className="border-t border-cf-line p-3">
        <div className={`flex items-center gap-2.5 ${collapsed ? "justify-center" : ""}`}>
          <div className="w-8 h-8 rounded-full bg-cf-elevated border border-cf-line flex items-center justify-center text-xs font-semibold text-cf-accent shrink-0">
            {initial}
          </div>
          {!collapsed && (
            <>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-cf-ink truncate">{name}</p>
                <p className="text-[11px] text-cf-subtle">{planLabel}</p>
              </div>
              <button
                onClick={handleLogout}
                className="p-1.5 rounded-lg text-cf-subtle hover:text-cf-err hover:bg-cf-err/10 transition-colors"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
        {collapsed && (
          <button
            onClick={handleLogout}
            className="mt-2 w-full flex items-center justify-center p-1.5 rounded-lg text-cf-subtle hover:text-cf-err hover:bg-cf-err/10 transition-colors"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>

      <button
        onClick={onToggle}
        className="absolute -right-3 top-16 w-6 h-6 rounded-full bg-cf-surface border border-cf-line flex items-center justify-center text-cf-muted hover:text-cf-ink hover:border-cf-accent transition-colors"
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        <ChevronLeft
          className={`w-3.5 h-3.5 transition-transform ${collapsed ? "rotate-180" : ""}`}
        />
      </button>
    </aside>
  );
}
