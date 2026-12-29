"use client";

import { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Mail, Lock, User, Eye, EyeOff } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/store";
import toast from "react-hot-toast";
import { BrandMark } from "@/components/BrandMark";

function safeRedirectPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/dashboard";
  return raw;
}

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const redirectTo = safeRedirectPath(redirectParam);
  const { setSession, isAuthenticated, isLoading } = useAuth();

  const [showPwd, setShowPwd] = useState(false);
  const [formData, setFormData] = useState({ full_name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace(redirectTo);
    }
  }, [isAuthenticated, isLoading, redirectTo, router]);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.full_name.trim() || !formData.email.trim() || !formData.password) {
      setError("Please fill in all fields");
      return;
    }
    if (formData.password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await api.signup({
        full_name: formData.full_name.trim(),
        email: formData.email.trim(),
        password: formData.password,
      });

      if (res.access_token && res.user) {
        setSession(res.access_token, res.user);
        toast.success("Welcome to CodeForge!");
        router.replace(redirectTo);
      } else {
        toast.success("Account created! Please sign in.");
        router.replace(redirectParam ? `/login?redirect=${encodeURIComponent(redirectTo)}` : "/login");
      }
    } catch (err: any) {
      setError(err.message || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  const loginHref = redirectParam
    ? `/login?redirect=${encodeURIComponent(redirectTo)}`
    : "/login";

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="surface-card p-8 sm:p-9"
    >
      <div className="text-center mb-7">
        <Link href="/" className="inline-flex items-center gap-2.5 mb-5">
          <BrandMark size={38} />
          <span className="text-lg font-bold text-cf-ink tracking-tight">
            Code<span className="text-cf-accent">Forge</span>
          </span>
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-cf-ink">Create your account</h1>
        <p className="text-cf-muted mt-1.5 text-sm">
          Get straight into your review workspace
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-cf-err/10 border border-cf-err/25 text-sm text-cf-err mb-4">
          {error}
        </div>
      )}

      <form onSubmit={handleSignup} className="space-y-3.5">
        <div className="relative">
          <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-cf-subtle" />
          <input
            type="text"
            placeholder="Full name"
            autoComplete="name"
            value={formData.full_name}
            onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
            className="w-full bg-cf-inset border border-cf-line rounded-xl py-2.5 pl-10 pr-4 text-sm text-cf-ink placeholder-cf-subtle focus:outline-none focus:border-cf-accent transition-colors"
          />
        </div>
        <div className="relative">
          <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-cf-subtle" />
          <input
            type="email"
            placeholder="Email address"
            autoComplete="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            className="w-full bg-cf-inset border border-cf-line rounded-xl py-2.5 pl-10 pr-4 text-sm text-cf-ink placeholder-cf-subtle focus:outline-none focus:border-cf-accent transition-colors"
          />
        </div>
        <div className="relative">
          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-cf-subtle" />
          <input
            type={showPwd ? "text" : "password"}
            placeholder="Password (min 8 characters)"
            autoComplete="new-password"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            className="w-full bg-cf-inset border border-cf-line rounded-xl py-2.5 pl-10 pr-12 text-sm text-cf-ink placeholder-cf-subtle focus:outline-none focus:border-cf-accent transition-colors"
          />
          <button
            type="button"
            onClick={() => setShowPwd(!showPwd)}
            aria-label={showPwd ? "Hide password" : "Show password"}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-cf-subtle hover:text-cf-ink transition-colors"
          >
            {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full btn-primary py-2.5 text-sm disabled:opacity-50 mt-1"
        >
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="text-center text-sm text-cf-muted mt-6">
        Already have an account?{" "}
        <Link href={loginHref} className="text-cf-accent hover:underline font-semibold">
          Sign in
        </Link>
      </p>
    </motion.div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="surface-card p-10 h-[420px]" />}>
      <SignupForm />
    </Suspense>
  );
}
