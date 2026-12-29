"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Code2,
  GitBranch,
  ArrowRight,
  Upload,
  X,
  FileText,
} from "lucide-react";
import toast from "react-hot-toast";
import { api } from "@/lib/api";
import { API_URL } from "@/lib/utils";
import { LiveReviewProgress } from "@/components/LiveReviewProgress";
import { SAMPLE_REVIEWS, QUICK_SAMPLE_REVIEW, type SampleReviewItem } from "@/components/SampleCodeLibrary";

interface ProgressStep {
  id: number;
  event: string;
  message: string;
  findings?: number;
  isComplete?: boolean;
  isError?: boolean;
}

function NewReviewContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "github" ? "github" : "code";
  const initialProjectId = searchParams.get("projectId") || "";

  const [method, setMethod] = useState<"code" | "upload" | "github">(initialTab);
  const [projects, setProjects] = useState<any[]>([]);
  const [projectId, setProjectId] = useState<string>(initialProjectId);
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("python");
  const [title, setTitle] = useState("");
  const [prDescription, setPrDescription] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState("");
  const [showProgress, setShowProgress] = useState(false);
  const [progressSteps, setProgressSteps] = useState<ProgressStep[]>([]);
  const [pendingSampleName, setPendingSampleName] = useState<string | null>(null);
  const [sampleCountdown, setSampleCountdown] = useState<number | null>(null);
  const [pendingSample, setPendingSample] = useState<SampleReviewItem | null>(null);
  const stepCounterRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sampleTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sampleInitializedRef = useRef<string | null>(null);

  useEffect(() => {
    api
      .getProjects()
      .then((data) => setProjects(data.items || []))
      .catch(() => {});
  }, []);

  const streamCodeReview = async (payload: {
    code: string;
    language: string;
    project_id?: number;
    title?: string;
    intent?: string;
  }) => {
    setError("");
    setPendingSampleName(null);
    stepCounterRef.current = 0;
    setProgressSteps([]);
    setShowProgress(true);

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/reviews/stream`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Failed to start review");
      }

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (reader) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              pushStep({
                event: data.event,
                message: data.message,
                findings: data.findings,
                isComplete:
                  data.event.includes("complete") ||
                  data.event.includes("completed"),
                isError: data.event.includes("failed"),
              });

              if (data.event === "review_complete" && data.review_id) {
                setTimeout(() => {
                  setShowProgress(false);
                  router.push(`/reviews/${data.review_id}`);
                }, 1000);
              }
            } catch {
              // Skip malformed SSE chunks
            }
          }
        }
      }
    } catch (err: any) {
      setShowProgress(false);
      setError(err.message || "Failed to start review");
      toast.error(err.message || "Failed to start review");
    }
  };

  useEffect(() => {
    const sampleId = searchParams.get("sample");
    if (!sampleId || sampleInitializedRef.current === sampleId) return;
    const allSamples = [...SAMPLE_REVIEWS, QUICK_SAMPLE_REVIEW];
    const found = allSamples.find((s) => s.id === sampleId);
    if (!found) return;

    setMethod("code");
    setTitle(found.name);
    setLanguage(found.language);
    setCode(found.code);
    setPrDescription(found.intent || "");
    setPendingSample(found);
    setPendingSampleName(found.name);
    setSampleCountdown(5);

    let remaining = 5;
    sampleTimerRef.current = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        if (sampleTimerRef.current) clearInterval(sampleTimerRef.current);
        sampleTimerRef.current = null;
        sampleInitializedRef.current = sampleId;
        setSampleCountdown(null);
        setPendingSample(null);
        streamCodeReview({
          code: found.code,
          language: found.language,
          title: found.name,
          intent: found.intent || undefined,
        });
      } else {
        setSampleCountdown(remaining);
      }
    }, 1000);

    return () => {
      if (sampleTimerRef.current) clearInterval(sampleTimerRef.current);
    };
  }, [searchParams]);

  const pushStep = (step: Omit<ProgressStep, "id">) => {
    stepCounterRef.current += 1;
    const next: ProgressStep = { ...step, id: stepCounterRef.current };
    setProgressSteps((prev) => [...prev, next]);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    const allowedExtensions = [
      ".py", ".js", ".ts", ".jsx", ".tsx", ".java", ".go",
      ".php", ".rb", ".c", ".cpp", ".rs", ".diff", ".patch",
    ];

    const validFiles = selected.filter((file) => {
      const ext = "." + file.name.split(".").pop()?.toLowerCase();
      return allowedExtensions.includes(ext);
    });

    const invalidCount = selected.length - validFiles.length;
    if (invalidCount > 0) {
      toast.error(`${invalidCount} file(s) skipped — unsupported type`);
    }

    setFiles((prev) => [...prev, ...validFiles].slice(0, 50));
    if (validFiles.length > 0) {
      toast.success(`${validFiles.length} file(s) added`);
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (method === "code" && (!code || code.trim().length < 5)) {
      setError("Please enter at least 5 characters of code");
      return;
    }
    if (method === "upload" && files.length === 0) {
      setError("Please select at least one file");
      return;
    }
    if (method === "github" && !repoUrl.trim().startsWith("https://github.com/")) {
      setError("Please enter a valid GitHub URL (https://github.com/owner/repo)");
      return;
    }

    const parsedProjectId = projectId ? Number(projectId) : undefined;

    if (method === "code") {
      await streamCodeReview({
        code,
        language,
        project_id: parsedProjectId,
        title: title || undefined,
        intent: prDescription || undefined,
      });
      return;
    }

    setError("");
    stepCounterRef.current = 0;
    setProgressSteps([]);
    setShowProgress(true);

    try {
      const token = localStorage.getItem("token");

      if (method === "upload") {
        pushStep({
          event: "parser_started",
          message: `Uploading ${files.length} file(s) & building cross-file context...`,
        });
        const formData = new FormData();
        files.forEach((file) => formData.append("files", file));
        if (title) formData.append("title", title);
        if (parsedProjectId) formData.append("project_id", String(parsedProjectId));
        if (prDescription) formData.append("intent", prDescription);

        const data = await api.uploadReviewFiles(formData);
        pushStep({
          event: "review_complete",
          message: "Multi-file review complete!",
          isComplete: true,
        });
        setShowProgress(false);
        router.push(`/reviews/${data.review_id}`);
      } else if (method === "github") {
        pushStep({
          event: "orchestrator_started",
          message: `Fetching ${repoUrl.trim()} & prioritizing source files...`,
        });
        const data = await api.reviewGithubRepo({
          repo_url: repoUrl.trim(),
          project_id: parsedProjectId,
          title: title || undefined,
          intent: prDescription || undefined,
        });
        pushStep({
          event: "review_complete",
          message: `Analyzed ${data.files_analyzed?.length || 0} key file(s) from ${data.repo_name}`,
          isComplete: true,
        });
        toast.success(`GitHub review complete (${data.repo_name})`);
        setShowProgress(false);
        router.push(`/reviews/${data.review_id}`);
      }
    } catch (err: any) {
      setShowProgress(false);
      setError(err.message || "Review failed");
      toast.error(err.message || "Review failed");
    }
  };

  const tabs = [
    { id: "code", icon: Code2, label: "Paste Code" },
    { id: "upload", icon: Upload, label: "Upload Files" },
    { id: "github", icon: GitBranch, label: "GitHub / PR" },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {showProgress && <LiveReviewProgress steps={progressSteps} />}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-bold">New Review</h1>
        <p className="text-[var(--text-secondary)] mt-1">
          Submit code, upload files, or scan a public GitHub repository
        </p>
      </motion.div>

      <div className="flex gap-1.5 mb-8 p-1 bg-cf-elevated rounded-xl">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setMethod(tab.id as any)}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-medium transition-all ${
              method === tab.id
                ? "bg-cf-accent/15 text-cf-accent"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {pendingSampleName && (
        <div className="mb-4 p-3.5 rounded-xl bg-cf-accent/10 border border-cf-accent/30 flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-2 h-2 rounded-full bg-cf-accent animate-pulse shrink-0" />
            <span className="text-cf-ink">
              Loaded <strong>{pendingSampleName}</strong> — review starts in{" "}
              <span className="font-mono font-bold text-cf-accent">
                {sampleCountdown ?? 0}s
              </span>
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (sampleTimerRef.current) clearInterval(sampleTimerRef.current);
                sampleInitializedRef.current = searchParams.get("sample");
                const target = pendingSample;
                setSampleCountdown(null);
                setPendingSample(null);
                setPendingSampleName(null);
                if (target) {
                  streamCodeReview({
                    code: target.code,
                    language: target.language,
                    title: target.name,
                    intent: target.intent || undefined,
                  });
                }
              }}
              className="text-xs font-semibold px-3 py-1 rounded-full bg-cf-accent text-white hover:bg-cf-accent-hover transition-colors"
            >
              Start now
            </button>
            <button
              type="button"
              onClick={() => {
                if (sampleTimerRef.current) clearInterval(sampleTimerRef.current);
                sampleInitializedRef.current = searchParams.get("sample");
                setSampleCountdown(null);
                setPendingSample(null);
                setPendingSampleName(null);
              }}
              className="text-xs font-semibold text-cf-muted hover:text-cf-ink"
            >
              Cancel auto-run
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-cf-err/10 border border-cf-err/25 text-sm text-cf-err mb-4">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
        <input
          type="text"
          placeholder="Review title (optional)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full bg-cf-elevated border border-cf-line rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-cf-accent"
        />
        <select
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          className="w-full bg-cf-elevated text-cf-ink border border-cf-line rounded-xl py-3 px-4 text-sm focus:outline-none"
        >
          <option value="">
            {method === "github" ? "Auto-create project from repo" : "No project (personal)"}
          </option>
          {projects.map((p) => (
            <option key={p.id} value={String(p.id)}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {method === "code" && (
        <div className="space-y-4">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="w-full bg-cf-elevated text-cf-ink border border-cf-line rounded-xl py-3 px-4 text-sm focus:outline-none"
          >
            <option value="python">Python</option>
            <option value="javascript">JavaScript</option>
            <option value="typescript">TypeScript</option>
            <option value="java">Java</option>
            <option value="go">Go</option>
          </select>
          <textarea
            placeholder="Paste your code here..."
            value={code}
            onChange={(e) => setCode(e.target.value)}
            rows={14}
            className="w-full bg-cf-elevated border border-cf-line rounded-xl p-4 text-sm font-mono focus:outline-none focus:border-cf-accent resize-y"
          />
        </div>
      )}

      {method === "upload" && (
        <div className="space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".py,.js,.ts,.jsx,.tsx,.java,.go,.php,.rb,.c,.cpp,.rs,.diff,.patch"
            onChange={handleFileSelect}
            className="hidden"
          />

          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-cf-line rounded-2xl p-12 text-center cursor-pointer hover:border-cf-accent/45 transition-all"
          >
            <Upload className="w-10 h-10 text-[var(--text-muted)] mx-auto mb-3" />
            <p className="font-medium">Click to select multiple files</p>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              Supports code & diff files — Max 50 files (cross-file context enabled)
            </p>
          </div>

          {files.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Selected Files ({files.length})</p>
              {files.map((file, i) => (
                <div
                  key={`${file.name}-${i}`}
                  className="flex items-center justify-between p-3 rounded-xl bg-cf-elevated border border-cf-line"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-4 h-4 text-cf-accent shrink-0" />
                    <span className="text-sm truncate">{file.name}</span>
                    <span className="text-xs text-[var(--text-muted)] shrink-0">
                      {(file.size / 1024).toFixed(1)} KB
                    </span>
                  </div>
                  <button
                    onClick={() => removeFile(i)}
                    className="p-1 rounded-lg hover:bg-cf-elevated shrink-0"
                  >
                    <X className="w-4 h-4 text-[var(--text-secondary)]" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {method === "github" && (
        <div className="space-y-3">
          <input
            type="text"
            placeholder="https://github.com/owner/repo  or  https://github.com/owner/repo/pull/123"
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            className="w-full bg-cf-elevated border border-cf-line rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-cf-accent"
          />
          <p className="text-xs text-[var(--text-secondary)]">
            Supports <strong>full repos</strong> (prioritizes high-signal source files + cross-file context) and <strong>Pull Request URLs</strong> (parses only changed hunks with <code className="text-cf-accent">unidiff</code> and uses the PR title/description for Logic Agent intent verification).
          </p>
        </div>
      )}

      <div className="mt-4">
        <input
          type="text"
          placeholder="What should this code do? (optional — helps Logic Agent verify intent)"
          value={prDescription}
          onChange={(e) => setPrDescription(e.target.value)}
          className="w-full bg-cf-elevated border border-cf-line rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-cf-accent"
        />
      </div>

      <button
        onClick={handleSubmit}
        className="w-full mt-6 btn-primary py-4 text-base flex items-center justify-center gap-2"
      >
        Start Review
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}

export default function NewReviewPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-cf-muted">Loading...</div>}>
      <NewReviewContent />
    </Suspense>
  );
}
