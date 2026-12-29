export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Header skeleton */}
      <div className="space-y-2">
        <div className="h-4 w-32 bg-cf-elevated rounded" />
        <div className="h-7 w-56 bg-cf-elevated rounded" />
        <div className="h-4 w-72 bg-cf-elevated rounded" />
      </div>

      {/* KPI skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="p-5 rounded-xl bg-cf-surface border border-cf-line">
            <div className="h-3 w-20 bg-cf-elevated rounded mb-3" />
            <div className="h-7 w-16 bg-cf-elevated rounded mb-2" />
            <div className="h-3 w-28 bg-cf-elevated rounded" />
          </div>
        ))}
      </div>

      {/* Chart + Attention skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 p-5 rounded-xl bg-cf-surface border border-cf-line">
          <div className="h-4 w-40 bg-cf-elevated rounded mb-4" />
          <div className="h-52 bg-cf-elevated rounded" />
        </div>
        <div className="p-5 rounded-xl bg-cf-surface border border-cf-line">
          <div className="h-4 w-32 bg-cf-elevated rounded mb-4" />
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-cf-elevated rounded" />
            ))}
          </div>
        </div>
      </div>

      {/* Agent coverage skeleton */}
      <div className="p-5 rounded-xl bg-cf-surface border border-cf-line">
        <div className="h-4 w-40 bg-cf-elevated rounded mb-4" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 bg-cf-elevated rounded" />
          ))}
        </div>
      </div>

      {/* Terminal skeleton */}
      <div className="rounded-xl bg-cf-inset border border-cf-line overflow-hidden">
        <div className="p-4 border-b border-cf-line">
          <div className="h-3 w-40 bg-cf-elevated rounded" />
        </div>
        <div className="p-4 space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-3 bg-cf-elevated rounded" style={{ width: `${70 - i * 8}%` }} />
          ))}
        </div>
      </div>

      {/* Table skeleton */}
      <div className="rounded-xl bg-cf-surface border border-cf-line overflow-hidden">
        <div className="p-5 border-b border-cf-line">
          <div className="h-3 w-28 bg-cf-elevated rounded mb-3" />
          <div className="h-8 bg-cf-elevated rounded" />
        </div>
        <div className="p-5 space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-10 bg-cf-elevated rounded" />
          ))}
        </div>
      </div>
    </div>
  );
}