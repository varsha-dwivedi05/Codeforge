import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-cf-canvas bg-pearl-aurora flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden">
      <div className="absolute inset-0 bg-subtle-dots pointer-events-none opacity-45" />
      <div className="relative z-10 w-full max-w-[420px]">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-cf-muted hover:text-cf-ink transition-colors mb-5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to CodeForge
        </Link>
        {children}
      </div>
    </div>
  );
}
