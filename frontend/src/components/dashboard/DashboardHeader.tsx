"use client";

import Link from "next/link";
import { Plus, FlaskConical } from "lucide-react";
import { useAuth } from "@/lib/store";

export function DashboardHeader() {
  const { user } = useAuth();
  const firstName = user?.full_name?.split(" ")[0] || "Developer";

  return (
    <div className="mb-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs text-cf-muted mb-1">Workspace / Overview</p>
          <h1 className="text-2xl font-bold text-cf-ink tracking-tight">
            Welcome back, {firstName}
          </h1>
          <p className="text-sm text-cf-subtle mt-1">
            Monitor your code health, agent telemetry, and verified findings.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href="/projects/new"
            className="btn-primary flex items-center gap-1.5 px-4 py-2 text-sm"
          >
            <Plus className="w-4 h-4" />
            New Review
          </Link>

          <Link
            href="/projects/new?sample=quick-sample"
            className="flex items-center gap-1.5 px-4 py-2 rounded-full border border-cf-line bg-cf-surface text-cf-muted text-sm hover:text-cf-ink hover:border-cf-accent/50 transition-colors"
          >
            <FlaskConical className="w-4 h-4 text-cf-accent" />
            Try Sample Review
          </Link>
        </div>
      </div>
    </div>
  );
}
