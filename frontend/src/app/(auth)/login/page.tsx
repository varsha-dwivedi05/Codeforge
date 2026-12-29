"use client";

import { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/lib/store";
import { BrandMark } from "@/components/BrandMark";

function safeRedirectPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/dashboard";
  return raw;
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const redirectTo = safeRedirectPath(redirectParam);
  const { login, isAuthenticated, isLoading } = useAuth();

  const [showPwd, setShowPwd] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace(redirectTo);
    }
  }, [isAuthenticated, isLoading, redirectTo, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Please fill in all fields");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await login(email.trim(), password);
      router.replace(redirectTo);
    } catch (err: any) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const signupHref = redirectParam
    ? `/signup?redirect=${encodeURIComponent(redirectTo)}`
    : "/signup";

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
        <h1 className="text-2xl font-bold tracking-tight text-cf-ink">Welcome back</h1>
        <p className="text-cf-muted mt-1.5 text-sm">Sign in to your workspace</p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-cf-err/10 border border-cf-err/25 text-sm text-cf-err mb-4">
          {error}
        </div>
      )}

      <form onSubmit={handleLogin} className="space-y-3.5">
        <div className="relative">
          <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-cf-subtle" />
          <input
            type="email"
            placeholder="Email address"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-cf-inset border border-cf-line rounded-xl py-2.5 pl-10 pr-4 text-sm text-cf-ink placeholder-cf-subtle focus:outline-none focus:border-cf-accent transition-colors"
          />
        </div>
        <div className="relative">
          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-cf-subtle" />
          <input
            type={showPwd ? "text" : "password"}
            placeholder="Password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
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
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <p className="text-center text-sm text-cf-muted mt-6">
        New to CodeForge?{" "}
        <Link href={signupHref} className="text-cf-accent hover:underline font-semibold">
          Create an account
        </Link>
      </p>
    </motion.div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="surface-card p-10 h-[360px]" />}>
      <LoginForm />
    </Suspense>
  );
}
