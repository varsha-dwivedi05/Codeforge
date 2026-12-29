"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("CodeForge route error:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-cf-canvas bg-pearl-aurora flex items-center justify-center px-4">
      <div className="surface-card p-8 sm:p-10 max-w-md w-full text-center">
        <div className="w-12 h-12 rounded-2xl bg-cf-err/12 text-cf-err flex items-center justify-center mx-auto mb-5">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-cf-ink mb-2">Something went wrong</h1>
        <p className="text-sm text-cf-muted leading-relaxed mb-6">
          An unexpected error interrupted this page. Try reloading the view, or head back home.
        </p>
        <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
          <button
            type="button"
            onClick={() => reset()}
            className="btn-primary text-sm inline-flex items-center justify-center gap-2 py-2.5 px-5"
          >
            <RotateCcw className="w-4 h-4" />
            Try again
          </button>
          <Link
            href="/"
            className="btn-secondary text-sm inline-flex items-center justify-center gap-2 py-2.5 px-5"
          >
            <Home className="w-4 h-4" />
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
