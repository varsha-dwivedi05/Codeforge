import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";

export function Footer() {
  return (
    <footer className="py-10 px-4 border-t border-cf-line bg-cf-surface/60 backdrop-blur-sm">
      <div className="max-w-[1520px] mx-auto px-2 sm:px-4 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandMark size={28} />
            <span className="font-bold text-cf-ink tracking-tight text-sm">
              Code<span className="text-cf-accent">Forge</span>
            </span>
          </Link>

          <div className="flex items-center gap-6 text-sm text-cf-muted">
            <Link href="/trust" className="hover:text-cf-ink transition-colors">
              Methodology
            </Link>
            <Link href="/privacy" className="hover:text-cf-ink transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-cf-ink transition-colors">
              Terms
            </Link>
          </div>

          <div className="flex items-center gap-2 text-xs text-cf-subtle">
            <ShieldCheck className="w-4 h-4 text-cf-ok" />
            <span>Evidence-first · Human decisions</span>
          </div>
        </div>

        <div className="mt-7 pt-5 border-t border-cf-line/70 text-center">
          <p className="text-xs text-cf-subtle">
            © {new Date().getFullYear()} CodeForge. Multi-agent code review with adversarial verification.
          </p>
        </div>
      </div>
    </footer>
  );
}
