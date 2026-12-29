import {
  AgentSummary,
  AttentionItem,
  HealthTrendPoint,
  RecentReviewRow,
  TerminalLogLine,
  ReviewSummary,
} from "./types";

export const mockAgents: AgentSummary[] = [
  {
    id: "security",
    name: "Security Agent",
    responsibility: "Threat detection",
    status: "complete",
    findings: 2,
    elapsedMs: 2400,
    currentOperation: "$ 2 findings normalized",
  },
  {
    id: "performance",
    name: "Performance Agent",
    responsibility: "Runtime efficiency",
    status: "complete",
    findings: 1,
    elapsedMs: 1800,
    currentOperation: "$ 1 finding normalized",
  },
  {
    id: "quality",
    name: "Quality Agent",
    responsibility: "Maintainability",
    status: "complete",
    findings: 3,
    elapsedMs: 2100,
    currentOperation: "$ 3 findings normalized",
  },
  {
    id: "logic",
    name: "Logic Agent",
    responsibility: "Intent consistency",
    status: "complete",
    findings: 1,
    elapsedMs: 2600,
    currentOperation: "$ 1 finding normalized",
  },
];

export const mockLatestReview: ReviewSummary = {
  id: "REV-8F2A",
  projectName: "CodeForge API",
  language: "Python",
  healthScore: 72,
  issueCount: 6,
  coverage: 100,
  status: "completed",
  processingTimeMs: 2800,
  createdAt: "Today, 8:42 PM",
  agents: mockAgents,
};

export const mockHealthTrend: HealthTrendPoint[] = [
  { date: "Jun 01", score: 61 },
  { date: "Jun 08", score: 67 },
  { date: "Jun 15", score: 64 },
  { date: "Jun 22", score: 72 },
  { date: "Jun 29", score: 78 },
];

export const mockAttentionItems: AttentionItem[] = [
  {
    severity: "high",
    title: "Potential SQL injection",
    location: "api/users.py · line 42",
    agent: "Security Agent",
  },
  {
    severity: "medium",
    title: "Project ownership filter not confirmed",
    location: "projects/routes.py · line 18",
    agent: "Logic Agent",
  },
  {
    severity: "medium",
    title: "Performance analysis unavailable",
    location: "Review coverage: 75%",
    agent: "Performance Agent",
  },
];

export const mockRecentReviews: RecentReviewRow[] = [
  {
    id: "rev_001",
    projectName: "CodeForge API",
    healthScore: 78,
    issueCount: 6,
    coverage: 100,
    status: "completed",
    date: "Today",
  },
  {
    id: "rev_002",
    projectName: "Demo Project",
    healthScore: 64,
    issueCount: 9,
    coverage: 75,
    status: "partial",
    date: "Yesterday",
  },
  {
    id: "rev_003",
    projectName: "Sample App",
    healthScore: 91,
    issueCount: 2,
    coverage: 100,
    status: "completed",
    date: "12 Aug",
  },
];

export const mockTerminalLogs: TerminalLogLine[] = [
  { timestamp: "20:42:01", message: "review accepted: rev_8F2A", type: "info" },
  { timestamp: "20:42:01", message: "language detected: python", type: "info" },
  { timestamp: "20:42:01", message: "secret scan completed: 0 secrets sent to AI", type: "success" },
  { timestamp: "20:42:02", message: "parser initialized: tree-sitter", type: "info" },
  { timestamp: "20:42:02", message: "orchestrator started: 4 agents", type: "info" },
  { timestamp: "20:42:03", message: "security_agent started", type: "info" },
  { timestamp: "20:42:03", message: "performance_agent started", type: "info" },
  { timestamp: "20:42:03", message: "quality_agent started", type: "info" },
  { timestamp: "20:42:03", message: "logic_agent started", type: "info" },
  { timestamp: "20:42:04", message: "performance_agent completed: 2 findings", type: "success" },
  { timestamp: "20:42:05", message: "security_agent completed: 1 finding", type: "success" },
  { timestamp: "20:42:05", message: "findings deduplicated: 4 unique issues", type: "info" },
  { timestamp: "20:42:06", message: "evidence validation completed", type: "success" },
  { timestamp: "20:42:06", message: "review completed: coverage 100%", type: "success" },
];