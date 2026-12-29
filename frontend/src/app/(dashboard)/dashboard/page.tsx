"use client";

import { useState, useEffect } from "react";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { PrivacyModeBanner } from "@/components/dashboard/PrivacyModeBanner";
import { KpiGrid } from "@/components/dashboard/KpiGrid";
import { HealthTrendCard } from "@/components/dashboard/HealthTrendCard";
import { AttentionCard } from "@/components/dashboard/AttentionCard";
import { AgentCoverage } from "@/components/dashboard/AgentCoverage";
import { RecentReviewsTable } from "@/components/dashboard/RecentReviewsTable";
import { ActivityTimeline } from "@/components/dashboard/ActivityTimeline";
import { SampleCodeLibrary } from "@/components/SampleCodeLibrary";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { api } from "@/lib/api";

export default function DashboardPage() {
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getDashboardSummary()
      .then((data) => setSummary(data))
      .catch(() => setSummary(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <>
      <DashboardHeader />
      <PrivacyModeBanner />
      <KpiGrid kpis={summary?.kpis} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="lg:col-span-2">
          <HealthTrendCard data={summary?.health_trend || []} />
        </div>
        <AttentionCard items={summary?.attention_items || []} />
      </div>

      <div className="mb-6">
        <h2 className="text-sm font-semibold text-cf-ink mb-3">
          Try a sample review
        </h2>
        <SampleCodeLibrary />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="lg:col-span-2">
          <AgentCoverage
            agents={summary?.latest_agents || []}
            coverage={summary?.kpis?.latest_coverage || 0}
          />
        </div>
        <ActivityTimeline items={summary?.activity || []} />
      </div>

      <RecentReviewsTable reviews={summary?.recent_reviews || []} />
    </>
  );
}
