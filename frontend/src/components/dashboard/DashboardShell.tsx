"use client";

import { useState, useEffect } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { MobileTopBar } from "@/components/layout/MobileTopBar";
import { CommandPalette } from "@/components/CommandPalette";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [assistantWidth, setAssistantWidth] = useState(0);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const checkViewport = () => setIsDesktop(window.innerWidth >= 1024);
    checkViewport();
    window.addEventListener("resize", checkViewport);

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    const onAssistantResize = (e: Event) => {
      const custom = e as CustomEvent<{ width: number }>;
      setAssistantWidth(custom.detail?.width || 0);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("codeforge-assistant-resize", onAssistantResize);
    return () => {
      window.removeEventListener("resize", checkViewport);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("codeforge-assistant-resize", onAssistantResize);
    };
  }, []);

  return (
    <div className="min-h-screen bg-cf-canvas text-cf-ink">
      <Sidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed((v) => !v)}
        onOpenPalette={() => setPaletteOpen(true)}
      />
      <MobileTopBar />
      <main
        className={`pt-14 lg:pt-0 transition-all duration-200 ${
          collapsed ? "lg:pl-[72px]" : "lg:pl-[252px]"
        }`}
        style={{ paddingRight: isDesktop && assistantWidth ? `${assistantWidth}px` : undefined }}
      >
        <div className="w-full max-w-[1680px] mx-auto p-4 sm:p-6 lg:px-10 lg:py-8">{children}</div>
      </main>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
