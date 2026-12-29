"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  FolderKanban,
  Plus,
  GitBranch,
  Users,
  ClipboardCheck,
  Trash2,
  ArrowRight,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import toast from "react-hot-toast";

interface ProjectItem {
  id: number;
  name: string;
  description?: string;
  repo_url?: string;
  language?: string;
  role: string;
  member_count: number;
  total_reviews: number;
  avg_health_score: number;
  created_at?: string;
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    repo_url: "",
    language: "python",
  });

  const loadProjects = () => {
    setLoading(true);
    api
      .getProjects()
      .then((data) => setProjects(data.items || []))
      .catch((err) => toast.error(err.message || "Failed to load projects"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Project name is required");
      return;
    }
    setCreating(true);
    try {
      await api.createProject({
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        repo_url: form.repo_url.trim() || undefined,
        language: form.language,
      });
      toast.success("Project created!");
      setForm({ name: "", description: "", repo_url: "", language: "python" });
      setShowCreate(false);
      loadProjects();
    } catch (err: any) {
      toast.error(err.message || "Failed to create project");
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Delete project "${name}" and all its reviews?`)) return;
    try {
      await api.deleteProject(id);
      toast.success("Project deleted");
      setProjects((prev) => prev.filter((p) => p.id !== id));
    } catch (err: any) {
      toast.error(err.message || "Failed to delete project");
    }
  };

  return (
    <div className="max-w-7xl mx-auto py-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-cf-ink">Projects</h1>
          <p className="text-sm text-cf-muted mt-1">
            Organize repositories, reviews, and collaborators
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/projects/new"
            className="px-4 py-2 rounded-lg border border-cf-line text-sm text-cf-ink hover:bg-cf-elevated transition-colors"
          >
            New Review
          </Link>
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cf-accent text-white text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            <Plus className="w-4 h-4" />
            New Project
          </button>
        </div>
      </div>

      {showCreate && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 p-5 rounded-xl border border-[rgba(148,163,184,0.2)] bg-cf-surface"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-cf-ink">Create Project</h2>
            <button
              onClick={() => setShowCreate(false)}
              className="p-1 text-cf-muted hover:text-cf-ink"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Project name *"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="bg-cf-elevated border border-cf-line rounded-lg px-3.5 py-2.5 text-sm text-cf-ink focus:outline-none focus:border-cf-accent/55"
            />
            <select
              value={form.language}
              onChange={(e) => setForm({ ...form, language: e.target.value })}
              className="bg-cf-elevated border border-cf-line rounded-lg px-3.5 py-2.5 text-sm text-cf-ink focus:outline-none"
            >
              <option value="python">Python</option>
              <option value="javascript">JavaScript</option>
              <option value="typescript">TypeScript</option>
              <option value="java">Java</option>
              <option value="go">Go</option>
            </select>
            <input
              type="text"
              placeholder="GitHub repo URL (optional)"
              value={form.repo_url}
              onChange={(e) => setForm({ ...form, repo_url: e.target.value })}
              className="bg-cf-elevated border border-cf-line rounded-lg px-3.5 py-2.5 text-sm text-cf-ink focus:outline-none focus:border-cf-accent/55"
            />
            <input
              type="text"
              placeholder="Short description (optional)"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="bg-cf-elevated border border-cf-line rounded-lg px-3.5 py-2.5 text-sm text-cf-ink focus:outline-none focus:border-cf-accent/55"
            />
            <div className="sm:col-span-2 flex justify-end gap-2 mt-1">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 rounded-lg text-sm text-cf-muted hover:text-cf-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-4 py-2 rounded-lg bg-cf-accent text-white text-sm font-semibold disabled:opacity-50"
              >
                {creating ? "Creating..." : "Create Project"}
              </button>
            </div>
          </form>
        </motion.div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-44 rounded-xl bg-cf-surface border border-cf-line animate-pulse"
            />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="p-14 rounded-xl border border-cf-line bg-cf-surface text-center">
          <FolderKanban className="w-10 h-10 text-cf-accent mx-auto mb-3" />
          <h2 className="text-base font-semibold text-cf-ink mb-1">
            No projects yet
          </h2>
          <p className="text-sm text-cf-muted max-w-md mx-auto mb-5">
            Create a project to group reviews, or run a GitHub repo review to automatically create one.
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => setShowCreate(true)}
              className="px-4 py-2 rounded-lg bg-cf-accent text-white text-sm font-semibold"
            >
              Create Project
            </button>
            <Link
              href="/projects/new?tab=github"
              className="px-4 py-2 rounded-lg border border-cf-line text-sm text-cf-ink hover:bg-cf-elevated"
            >
              Review GitHub Repo
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p, i) => (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="p-5 rounded-xl border border-cf-line bg-cf-surface hover:border-cf-accent/45 transition-all flex flex-col"
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <Link
                  href={`/projects/${p.id}`}
                  className="font-semibold text-cf-ink hover:text-cf-accent transition-colors truncate"
                >
                  {p.name}
                </Link>
                {p.role === "owner" && (
                  <button
                    onClick={() => handleDelete(p.id, p.name)}
                    className="p-1 text-cf-muted hover:text-cf-err transition-colors shrink-0"
                    aria-label="Delete project"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <p className="text-xs text-cf-muted mb-3 line-clamp-2 min-h-[2rem]">
                {p.description || "No description"}
              </p>

              {p.repo_url && (
                <a
                  href={p.repo_url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 text-xs text-cf-accent hover:underline mb-3 truncate"
                >
                  <GitBranch className="w-3 h-3 shrink-0" />
                  <span className="truncate">{p.repo_url.replace("https://github.com/", "")}</span>
                </a>
              )}

              <div className="mt-auto pt-3 border-t border-cf-line flex items-center justify-between text-xs text-cf-muted">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    {p.total_reviews}
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {p.member_count}
                  </span>
                  <span
                    className={`font-semibold ${
                      p.avg_health_score >= 75
                        ? "text-cf-accent"
                        : p.avg_health_score > 0
                        ? "text-cf-warn"
                        : "text-cf-muted"
                    }`}
                  >
                    {p.avg_health_score > 0 ? `${p.avg_health_score}/100` : "—"}
                  </span>
                </div>
                <Link
                  href={`/projects/${p.id}`}
                  className="text-cf-accent hover:underline flex items-center gap-1"
                >
                  Open <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
