export function CardSkeleton() {
  return (
    <div className="glass-card p-6 animate-pulse">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-xl bg-cf-elevated" />
        <div className="space-y-2 flex-1">
          <div className="h-4 bg-cf-elevated rounded w-3/4" />
          <div className="h-3 bg-cf-elevated rounded w-1/2" />
        </div>
      </div>
      <div className="space-y-2">
        <div className="h-3 bg-cf-elevated rounded w-full" />
        <div className="h-3 bg-cf-elevated rounded w-5/6" />
      </div>
    </div>
  );
}

export function ReviewSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      {[1, 2, 3].map((i) => (
        <div key={i} className="glass-card p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-cf-elevated shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-5 w-16 bg-cf-elevated rounded-full" />
              <div className="h-4 bg-cf-elevated rounded w-3/4" />
              <div className="h-3 bg-cf-elevated rounded w-full" />
              <div className="h-14 bg-cf-elevated rounded mt-3" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="glass-card p-6">
            <div className="h-4 w-16 bg-cf-elevated rounded mb-4" />
            <div className="h-8 w-20 bg-cf-elevated rounded" />
          </div>
        ))}
      </div>
      <div className="glass-card p-6">
        <div className="h-5 w-32 bg-cf-elevated rounded mb-4" />
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-12 bg-cf-elevated rounded" />
          ))}
        </div>
      </div>
    </div>
  );
}