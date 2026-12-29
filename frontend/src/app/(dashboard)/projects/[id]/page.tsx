"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  GitBranch,
  Plus,
  Users,
  Clock,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { api } from "@/lib/api";
import { ReviewStatusBadge } from "@/components/dashboard/ReviewStatusBadge";
import toast from "react-hot-toast";

export default function ProjectDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const projectId = Number(id);
  const [project, setProject] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState("");
  const [scanningGithub, setScanningGithub] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [projData, memberData] = await Promise.all([
        api.getProject(projectId),
        api.getProjectMembers(projectId),
      ]);
      setProject(projData);
      setMembers(memberData.items || []);
    } catch (err: any) {
      toast.error(err.message || "Failed to load project");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (projectId) loadData();
  }, [projectId]);

  const handleScanGithub = async () => {
    if (!project?.repo_url) return;
    setScanningGithub(true);
    toast.loading("Fetching repository and running 4 AI agents...", { id: "gh-scan" });
    try {
      const res = await api.reviewGithubRepo({
        repo_url: project.repo_url,
        project_id: projectId,
      });
      toast.success("GitHub review complete!", { id: "gh-scan" });
      router.push(`/reviews/${res.review_id}`);
    } catch (err: any) {
      toast.error(err.message || "GitHub review failed", { id: "gh-scan" });
    } finally {
      setScanningGithub(false);
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    try {
      await api.addProjectMember(projectId, inviteEmail.trim());
      toast.success("Member added!");
      setInviteEmail("");
      const memberData = await api.getProjectMembers(projectId);
      setMembers(memberData.items || []);
    } catch (err: any) {
      toast.error(err.message || "Failed to add member");
    }
  };

  const handleRemoveMember = async (memberUserId: number) => {
    try {
      await api.removeProjectMember(projectId, memberUserId);
      toast.success("Member removed");
      setMembers((prev) => prev.filter((m) => m.user_id !== memberUserId));
    } catch (err: any) {
      toast.error(err.message || "Failed to remove member");
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-cf-muted">Loading project...</div>
    );
  }

  if (!project) {
    return (
      <div className="py-20 text-center">
        <p className="text-cf-ink mb-4">Project not found.</p>
        <Link href="/projects" className="text-cf-accent hover:underline text-sm">
          Back to Projects
        </Link>
      </div>
    );
  }

  const reviews = project.reviews || [];

  return (
    <div className="max-w-7xl mx-auto py-4">
      <Link
        href="/projects"
        className="inline-flex items-center gap-1.5 text-sm text-cf-muted hover:text-cf-ink mb-5"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Projects
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-cf-ink">{project.name}</h1>
          <p className="text-sm text-cf-muted mt-1">
            {project.description || "No description"}
          </p>
          {project.repo_url && (
            <a
              href={project.repo_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-cf-accent hover:underline mt-2"
            >
              <GitBranch className="w-3.5 h-3.5" />
              {project.repo_url}
            </a>
          )}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {project.repo_url && (
            <button
              onClick={handleScanGithub}
              disabled={scanningGithub}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-cf-accent/45 bg-cf-accent/15 text-cf-accent text-sm font-medium hover:bg-cf-accent/25 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${scanningGithub ? "animate-spin" : ""}`} />
              {scanningGithub ? "Scanning..." : "Scan GitHub Repo"}
            </button>
          )}
          <Link
            href={`/projects/new?projectId=${projectId}`}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cf-accent text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" /> New Review
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="p-4 rounded-xl border border-cf-line bg-cf-surface">
              <p className="text-xs text-cf-muted">Total Reviews</p>
              <p className="text-2xl font-bold text-cf-ink mt-1">{project.total_reviews}</p>
            </div>
            <div className="p-4 rounded-xl border border-cf-line bg-cf-surface">
              <p className="text-xs text-cf-muted">Average Health</p>
              <p className="text-2xl font-bold text-cf-accent mt-1">
                {project.avg_health_score > 0 ? `${project.avg_health_score}/100` : "—"}
              </p>
            </div>
          </div>

          <h2 className="text-sm font-semibold text-cf-ink">Project Reviews</h2>
          {reviews.length === 0 ? (
            <div className="p-8 rounded-xl border border-cf-line bg-cf-surface text-center text-sm text-cf-muted">
              No reviews yet for this project.
            </div>
          ) : (
            reviews.map((r: any) => (
              <Link
                key={r.id}
                href={`/reviews/${r.id}`}
                className="block p-4 rounded-xl border border-cf-line bg-cf-surface hover:border-cf-accent/45 transition-all"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-medium text-sm text-cf-ink">
                    {r.title || `Review #${r.id}`}
                  </span>
                  <ReviewStatusBadge status={r.status || "completed"} />
                </div>
                <div className="flex items-center gap-4 text-xs text-cf-muted">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {r.created_at ? new Date(r.created_at).toLocaleDateString() : "N/A"}
                  </span>
                  <span>{r.issues || 0} issues</span>
                  <span>{Math.round(r.score || 0)}/100</span>
                </div>
              </Link>
            ))
          )}
        </div>

        <div className="p-5 rounded-xl border border-cf-line bg-cf-surface h-fit">
          <h2 className="text-sm font-semibold text-cf-ink flex items-center gap-2 mb-4">
            <Users className="w-4 h-4 text-cf-accent" />
            Members ({members.length})
          </h2>
          <div className="space-y-3 mb-4">
            {members.map((m) => (
              <div key={m.user_id} className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm text-cf-ink truncate">{m.full_name}</p>
                  <p className="text-xs text-cf-muted truncate">{m.email}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] px-2 py-0.5 rounded bg-cf-elevated text-cf-muted capitalize">
                    {m.role}
                  </span>
                  {project.role === "owner" && m.role !== "owner" && (
                    <button
                      onClick={() => handleRemoveMember(m.user_id)}
                      className="p-1 text-cf-muted hover:text-cf-err"
                      aria-label="Remove member"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {project.role === "owner" && (
            <form onSubmit={handleInvite} className="pt-3 border-t border-cf-line space-y-2">
              <input
                type="email"
                placeholder="Invite registered user by email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className="w-full bg-cf-elevated border border-cf-line rounded-lg px-3 py-2 text-xs text-cf-ink focus:outline-none focus:border-cf-accent/55"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-lg bg-cf-accent/15 text-cf-accent text-xs font-medium hover:bg-cf-accent/25"
              >
                Add Member
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
