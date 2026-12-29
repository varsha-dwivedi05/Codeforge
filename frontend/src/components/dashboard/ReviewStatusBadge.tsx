import { CheckCircle2, Loader2, AlertCircle, XCircle, Clock3 } from "lucide-react";
import { ReviewStatus } from "@/lib/types";

const statusConfig: Record<
  ReviewStatus,
  { color: string; bg: string; icon: any; label: string }
> = {
  completed: { color: "text-emerald-400", bg: "bg-emerald-500/10", icon: CheckCircle2, label: "Complete" },
  running: { color: "text-cf-warn", bg: "bg-cf-warn/12", icon: Loader2, label: "Running" },
  partial: { color: "text-cf-warn", bg: "bg-cf-warn/12", icon: AlertCircle, label: "Partial" },
  failed: { color: "text-rose-400", bg: "bg-rose-500/10", icon: XCircle, label: "Failed" },
  queued: { color: "text-sky-400", bg: "bg-sky-500/10", icon: Clock3, label: "Queued" },
  preparing: { color: "text-sky-400", bg: "bg-sky-500/10", icon: Clock3, label: "Preparing" },
  cancelled: { color: "text-cf-subtle", bg: "bg-cf-elevated", icon: XCircle, label: "Cancelled" },
};

export function ReviewStatusBadge({ status }: { status: ReviewStatus | string }) {
  const config = statusConfig[status as ReviewStatus] || statusConfig.queued;
  const IconComponent = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border border-cf-line ${config.bg} ${config.color}`}
    >
      <IconComponent className={`w-3.5 h-3.5 ${status === "running" ? "animate-spin" : ""}`} />
      {config.label}
    </span>
  );
}
