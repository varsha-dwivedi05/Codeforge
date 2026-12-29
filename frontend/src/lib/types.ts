export type AgentId = "security" | "performance" | "quality" | "logic";

export type AgentStatus = "queued" | "running" | "complete" | "partial" | "failed";

export type ReviewStatus =
  | "queued"
  | "preparing"
  | "running"
  | "partial"
  | "completed"
  | "failed"
  | "cancelled";

export type AgentSummary = {
  id: AgentId;
  name: string;
  responsibility: string;
  status: AgentStatus;
  findings: number;
  elapsedMs?: number;
  currentOperation?: string;
};

export type ReviewSummary = {
  id: string;
  projectName: string;
  language: string;
  healthScore?: number;
  issueCount: number;
  coverage: number;
  status: ReviewStatus;
  processingTimeMs?: number;
  createdAt: string;
  agents: AgentSummary[];
};

export type KpiData = {
  label: string;
  value: string;
  supportingText: string;
  icon: "reviews" | "health" | "issues" | "coverage";
};

export type HealthTrendPoint = {
  date: string;
  score: number;
};

export type AttentionItem = {
  severity: "high" | "medium" | "low";
  title: string;
  location: string;
  agent: string;
};

export type TerminalLogLine = {
  timestamp: string;
  message: string;
  type: "info" | "success" | "warning" | "error";
};

export type RecentReviewRow = {
  id: string;
  projectName: string;
  healthScore: number;
  issueCount: number;
  coverage: number;
  status: ReviewStatus;
  date: string;
};