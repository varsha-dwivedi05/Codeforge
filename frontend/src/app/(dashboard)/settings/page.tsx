"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { User, Lock, Bell, Sun, Moon, Check } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "@/lib/store";
import { api } from "@/lib/api";

export default function SettingsPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("profile");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwSaving, setPwSaving] = useState(false);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      toast.error("Please fill in all password fields");
      return;
    }
    if (newPassword.length < 8) {
      toast.error("New password must be at least 8 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }
    setPwSaving(true);
    try {
      await api.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      toast.success("Password updated successfully");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      toast.error(err.message || "Could not update password");
    } finally {
      setPwSaving(false);
    }
  };

  useEffect(() => {
    const isDark = document.documentElement.classList.contains("dark");
    setTheme(isDark ? "dark" : "light");
  }, []);

  const selectTheme = (next: "light" | "dark") => {
    setTheme(next);
    document.documentElement.classList.toggle("light", next === "light");
    document.documentElement.classList.toggle("dark", next === "dark");
    localStorage.setItem("theme", next);
  };

  const tabs = [
    { id: "profile", icon: User, label: "Profile" },
    { id: "appearance", icon: Sun, label: "Appearance" },
    { id: "security", icon: Lock, label: "Security" },
    { id: "notifications", icon: Bell, label: "Notifications" },
  ];

  return (
    <div className="max-w-4xl mx-auto py-4">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-cf-ink">Settings</h1>
        <p className="text-sm text-cf-muted mt-1">Manage your account and workspace preferences</p>
      </div>

      <div className="inline-flex gap-1 mb-6 p-1 bg-cf-surface border border-cf-line rounded-xl overflow-x-auto max-w-full shadow-[var(--shadow-card)]">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                active ? "text-cf-ink" : "text-cf-muted hover:text-cf-ink"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="settings-tab"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-lg bg-cf-elevated border border-cf-strong/60"
                />
              )}
              <tab.icon className={`relative z-10 w-3.5 h-3.5 ${active ? "text-cf-accent" : ""}`} />
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === "profile" && (
        <div className="surface-card p-6 flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-cf-elevated border border-cf-line flex items-center justify-center text-2xl font-semibold text-cf-accent shrink-0">
            {user?.full_name?.charAt(0)?.toUpperCase() || "U"}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-base text-cf-ink truncate">
              {user?.full_name || "User"}
            </p>
            <p className="text-sm text-cf-muted truncate">{user?.email || "email@example.com"}</p>
            <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full bg-cf-accent/12 text-cf-accent text-[11px] font-mono capitalize">
              {user?.role || "free"} plan
            </span>
          </div>
        </div>
      )}

      {activeTab === "appearance" && (
        <div className="surface-card p-6 space-y-4">
          <div>
            <p className="font-semibold text-sm text-cf-ink">Workspace Theme</p>
            <p className="text-xs text-cf-muted mt-1">
              Pearl Light is active by default. Switch to Obsidian Dark anytime — your choice is saved automatically.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => selectTheme("light")}
              className={`p-4 rounded-xl border text-left transition-all flex items-start justify-between gap-3 ${
                theme === "light"
                  ? "border-cf-accent bg-cf-accent/10"
                  : "border-cf-line bg-cf-inset/70 hover:border-cf-strong"
              }`}
            >
              <div className="flex items-start gap-3">
                <Sun className="w-4 h-4 text-cf-accent mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-cf-ink">Pearl Light</p>
                  <p className="text-xs text-cf-muted mt-0.5">Soft lavender-white daylight (Default)</p>
                </div>
              </div>
              {theme === "light" && <Check className="w-4 h-4 text-cf-accent shrink-0" />}
            </button>

            <button
              type="button"
              onClick={() => selectTheme("dark")}
              className={`p-4 rounded-xl border text-left transition-all flex items-start justify-between gap-3 ${
                theme === "dark"
                  ? "border-cf-accent bg-cf-accent/10"
                  : "border-cf-line bg-cf-inset/70 hover:border-cf-strong"
              }`}
            >
              <div className="flex items-start gap-3">
                <Moon className="w-4 h-4 text-cf-orchid mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-cf-ink">Obsidian Dark</p>
                  <p className="text-xs text-cf-muted mt-0.5">Deep black canvas with violet accents</p>
                </div>
              </div>
              {theme === "dark" && <Check className="w-4 h-4 text-cf-accent shrink-0" />}
            </button>
          </div>
        </div>
      )}

      {activeTab === "security" && (
        <div className="surface-card p-6 space-y-6">
          <div>
            <p className="font-semibold text-sm text-cf-ink">Authentication & Security</p>
            <p className="text-xs text-cf-muted leading-relaxed mt-1">
              Your account is protected with bcrypt password hashing, JWT session tokens, and IP/email rate limiting on authentication endpoints.
            </p>
            <span className="inline-block mt-3 px-2.5 py-1 rounded-full bg-cf-ok/12 text-cf-ok text-xs font-medium">
              JWT Session &amp; Rate Limiting Active
            </span>
          </div>

          <form onSubmit={handlePasswordChange} className="pt-5 border-t border-cf-line space-y-3 max-w-sm">
            <p className="font-semibold text-sm text-cf-ink">Change Password</p>
            <input
              type="password"
              placeholder="Current password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full bg-cf-inset border border-cf-line rounded-xl py-2.5 px-3.5 text-sm text-cf-ink placeholder-cf-subtle focus:outline-none focus:border-cf-accent"
            />
            <input
              type="password"
              placeholder="New password (min 8 characters)"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full bg-cf-inset border border-cf-line rounded-xl py-2.5 px-3.5 text-sm text-cf-ink placeholder-cf-subtle focus:outline-none focus:border-cf-accent"
            />
            <input
              type="password"
              placeholder="Confirm new password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full bg-cf-inset border border-cf-line rounded-xl py-2.5 px-3.5 text-sm text-cf-ink placeholder-cf-subtle focus:outline-none focus:border-cf-accent"
            />
            <button
              type="submit"
              disabled={pwSaving}
              className="btn-primary text-xs py-2.5 px-5 disabled:opacity-50"
            >
              {pwSaving ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>
      )}

      {activeTab === "notifications" && (
        <div className="surface-card p-6 space-y-2">
          <p className="font-semibold text-sm text-cf-ink">Notifications</p>
          <p className="text-xs text-cf-muted leading-relaxed">
            In-app toast alerts are enabled for completed reviews, project updates, and errors. Email digest preferences are planned for a future release.
          </p>
        </div>
      )}
    </div>
  );
}
