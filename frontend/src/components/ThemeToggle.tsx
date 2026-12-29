"use client";

import { Sun, Moon } from "lucide-react";
import { useState, useEffect } from "react";

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("theme");
    const initial: "light" | "dark" = stored === "dark" ? "dark" : "light";
    setTheme(initial);
    document.documentElement.classList.toggle("light", initial === "light");
    document.documentElement.classList.toggle("dark", initial === "dark");
    setMounted(true);
  }, []);

  const toggle = () => {
    const next: "light" | "dark" = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.classList.toggle("light", next === "light");
    document.documentElement.classList.toggle("dark", next === "dark");
    localStorage.setItem("theme", next);
  };

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
        title={theme === "light" ? "Switch to Obsidian Dark" : "Switch to Pearl Light"}
        className="w-9 h-9 rounded-full border border-cf-line bg-cf-surface/90 text-cf-ink hover:border-cf-accent/50 hover:bg-cf-elevated flex items-center justify-center transition-colors shrink-0"
      >
        {mounted && theme === "dark" ? (
          <Sun className="w-4 h-4 text-cf-warn" />
        ) : (
          <Moon className="w-4 h-4 text-cf-accent" />
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle theme"
      aria-pressed={theme === "dark"}
      className="relative w-[56px] h-7 rounded-full bg-cf-elevated border border-cf-line transition-colors duration-200 overflow-hidden shrink-0"
    >
      <span
        className={`absolute top-[3px] left-[3px] w-5 h-5 rounded-full bg-cf-accent flex items-center justify-center shadow transition-transform duration-200 ${
          mounted && theme === "dark" ? "translate-x-[28px]" : "translate-x-0"
        }`}
      >
        {mounted && theme === "dark" ? (
          <Moon className="w-3 h-3 text-white" />
        ) : (
          <Sun className="w-3 h-3 text-white" />
        )}
      </span>
    </button>
  );
}
