"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Users, Mail, Shield, Crown, Trash2, FolderKanban } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/lib/store";
import { api } from "@/lib/api";
import toast from "react-hot-toast";

export default function TeamPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<any[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviting, setInviting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getProjects()
      .then((data) => {
        const items = data.items || [];
        setProjects(items);
        if (items.length > 0) setSelectedProjectId(items[0].id);
      })
      .catch((err) => toast.error(err.message || "Failed to load projects"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedProjectId) return;
    api
      .getProjectMembers(selectedProjectId)
      .then((data) => setMembers(data.items || []))
      .catch((err) => toast.error(err.message || "Failed to load members"));
  }, [selectedProjectId]);

  const selectedProject = projects.find((p) => p.id === selectedProjectId);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId || !inviteEmail.trim()) return;
    setInviting(true);
    try {
      await api.addProjectMember(selectedProjectId, inviteEmail.trim());
      toast.success("Member added!");
      setInviteEmail("");
      const data = await api.getProjectMembers(selectedProjectId);
      setMembers(data.items || []);
    } catch (err: any) {
      toast.error(err.message || "Failed to invite member");
    } finally {
      setInviting(false);
    }
  };

  const handleRemove = async (memberUserId: number) => {
    if (!selectedProjectId) return;
    try {
      await api.removeProjectMember(selectedProjectId, memberUserId);
      toast.success("Member removed");
      setMembers((prev) => prev.filter((m) => m.user_id !== memberUserId));
    } catch (err: any) {
      toast.error(err.message || "Failed to remove member");
    }
  };

  if (loading) {
    return <div className="py-20 text-center text-cf-muted">Loading team...</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-cf-ink">Team</h1>
          <p className="text-sm text-cf-muted mt-1">
            Manage collaborators per project
          </p>
        </div>
        {projects.length > 0 && (
          <select
            value={selectedProjectId || ""}
            onChange={(e) => setSelectedProjectId(Number(e.target.value))}
            className="bg-cf-elevated border border-cf-line rounded-lg px-3.5 py-2 text-sm text-cf-ink"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {projects.length === 0 ? (
        <div className="p-12 rounded-xl border border-cf-line bg-cf-surface text-center">
          <FolderKanban className="w-10 h-10 text-cf-accent mx-auto mb-3" />
          <p className="text-sm font-medium text-cf-ink mb-1">No projects yet</p>
          <p className="text-xs text-cf-muted mb-4">
            Create a project first to invite collaborators.
          </p>
          <Link
            href="/projects"
            className="inline-block px-4 py-2 rounded-lg bg-cf-accent text-white text-sm font-semibold"
          >
            Go to Projects
          </Link>
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-cf-line bg-cf-surface overflow-hidden">
            <div className="p-5 border-b border-cf-line flex items-center justify-between">
              <h3 className="text-sm font-semibold text-cf-ink">
                Members ({members.length})
              </h3>
              <span className="text-xs text-cf-muted">
                {selectedProject?.name}
              </span>
            </div>
            <div className="divide-y divide-cf-line">
              {members.map((member) => (
                <div
                  key={member.user_id}
                  className="flex items-center justify-between p-4 hover:bg-cf-elevated/50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cf-accent to-cf-orchid flex items-center justify-center text-sm font-semibold text-white shrink-0">
                      {(member.full_name || "U").charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-cf-ink truncate">
                        {member.full_name}
                        {member.email === user?.email && (
                          <span className="text-xs text-cf-muted ml-2">(You)</span>
                        )}
                      </p>
                      <p className="text-xs text-cf-muted flex items-center gap-1 truncate">
                        <Mail className="w-3 h-3 shrink-0" />
                        {member.email}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium ${
                        member.role === "owner"
                          ? "bg-cf-warn/10 text-cf-warn"
                          : "bg-cf-accent-light/10 text-cf-accent"
                      }`}
                    >
                      {member.role === "owner" ? (
                        <Crown className="w-3 h-3" />
                      ) : (
                        <Shield className="w-3 h-3" />
                      )}
                      {member.role}
                    </span>
                    {selectedProject?.role === "owner" && member.role !== "owner" && (
                      <button
                        onClick={() => handleRemove(member.user_id)}
                        className="p-2 rounded-lg text-cf-muted hover:text-cf-err hover:bg-cf-err/10"
                        aria-label="Remove member"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {selectedProject?.role === "owner" && (
            <form onSubmit={handleInvite} className="mt-4 flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                placeholder="Registered collaborator's email address"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className="flex-1 bg-cf-elevated border border-cf-line rounded-lg px-4 py-2.5 text-sm text-cf-ink focus:outline-none focus:border-cf-accent/55"
              />
              <button
                type="submit"
                disabled={inviting}
                className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-cf-accent text-white text-sm font-semibold disabled:opacity-50"
              >
                <Users className="w-4 h-4" />
                {inviting ? "Adding..." : "Invite Member"}
              </button>
            </form>
          )}
        </>
      )}
    </motion.div>
  );
}
