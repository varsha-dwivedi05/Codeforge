import {
  Shield,
  Zap,
  BadgeCheck,
  GitCompare,
  FileCode2,
  Cpu,
  ClipboardCheck,
  LockKeyhole,
  Server,
  UserCheck,
} from "lucide-react";

export const navLinks = [
  { name: "Features", href: "#features" },
  { name: "How It Works", href: "#how-it-works" },
  { name: "Trust", href: "/trust" },
];

export const agents = [
  {
    icon: Shield,
    name: "Security Agent",
    desc: "Detects OWASP Top 10 patterns, traces potential attack paths, and flags hardcoded secrets.",
    color: "from-cyan-500/20 to-blue-500/10",
    border: "border-cyan-500/20",
    iconColor: "text-cyan-400",
  },
  {
    icon: Zap,
    name: "Performance Agent",
    desc: "Identifies N+1 queries, memory leaks, and algorithmic inefficiencies before production.",
    color: "from-yellow-500/20 to-orange-500/10",
    border: "border-yellow-500/20",
    iconColor: "text-yellow-400",
  },
  {
    icon: BadgeCheck,
    name: "Quality Agent",
    desc: "Enforces naming conventions, complexity thresholds, and documentation standards.",
    color: "from-blue-500/20 to-purple-500/10",
    border: "border-blue-500/20",
    iconColor: "text-blue-400",
  },
  {
    icon: GitCompare,
    name: "Logic Agent",
    desc: "Compares your stated intent against actual implementation. Flags gaps no other tool catches.",
    color: "from-purple-500/20 to-pink-500/10",
    border: "border-purple-500/20",
    iconColor: "text-purple-400",
  },
];

export const howItWorks = [
  {
    icon: FileCode2,
    step: "01",
    title: "Submit Your Code",
    desc: "Paste a snippet, upload a diff, or connect a repository. Your code stays protected.",
  },
  {
    icon: Cpu,
    step: "02",
    title: "Four Agents Analyze",
    desc: "Security, Performance, Quality, and Logic agents run simultaneously in parallel.",
  },
  {
    icon: ClipboardCheck,
    step: "03",
    title: "Review With Confidence",
    desc: "Every finding shows severity, evidence, and a confidence score. You make the final call.",
  },
];

export const trustPoints = [
  {
    icon: LockKeyhole,
    title: "Secret-Masked Processing",
    desc: "Detected API keys and credentials are replaced with placeholders before external AI analysis. Submitted reviews stay in your history until deleted.",
  },
  {
    icon: UserCheck,
    title: "Human Verification",
    desc: "CodeForge never auto-commits or modifies your repository. Every finding is a reviewable suggestion that requires your approval.",
  },
  {
    icon: Server,
    title: "Self-Hosting Ready",
    desc: "Deploy CodeForge with your own database, SMTP credentials, and AI provider keys using the included Docker setup.",
  },
];

export const limitations = [
  "CodeForge detects known patterns — it cannot prove code is completely secure.",
  "Findings may include false positives or miss real bugs even after Critic verification.",
  "Repository scans analyze a prioritized subset of context-ranked files rather than full runtime execution.",
  "Always review and test suggested fixes before merging into critical systems.",
];