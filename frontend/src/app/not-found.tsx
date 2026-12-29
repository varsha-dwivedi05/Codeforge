import Link from "next/link";
import { ArrowLeft, Home } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-cf-canvas bg-pearl-aurora flex items-center justify-center px-4">
      <div className="surface-card p-8 sm:p-10 max-w-md w-full text-center">
        <div className="flex justify-center mb-5">
          <BrandMark size={40} />
        </div>
        <p className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-cf-accent mb-2">
          404 · Not found
        </p>
        <h1 className="text-2xl font-bold text-cf-ink mb-2">Page not found</h1>
        <p className="text-sm text-cf-muted leading-relaxed mb-6">
          The page or review you&apos;re looking for doesn&apos;t exist or may have been deleted.
        </p>
        <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
          <Link
            href="/dashboard"
            className="btn-primary text-sm inline-flex items-center justify-center gap-2 py-2.5 px-5"
          >
            <ArrowLeft className="w-4 h-4" />
            Open Workspace
          </Link>
          <Link
            href="/"
            className="btn-secondary text-sm inline-flex items-center justify-center gap-2 py-2.5 px-5"
          >
            <Home className="w-4 h-4" />
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
