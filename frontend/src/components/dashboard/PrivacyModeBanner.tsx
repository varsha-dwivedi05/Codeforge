import { ShieldCheck, ArrowRight } from "lucide-react";
import Link from "next/link";

export function PrivacyModeBanner() {
  return (
    <div className="mb-6 p-4 rounded-xl border border-[rgba(113,183,255,0.2)] bg-cf-elevated flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div className="flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-cf-accent shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-cf-ink">
            Demo mode · External AI analysis enabled
          </p>
          <p className="text-xs text-cf-muted mt-0.5">
            Use public, synthetic, or non-confidential code for this demo.
          </p>
        </div>
      </div>
      <Link
        href="/privacy"
        className="flex items-center gap-1 text-xs text-cf-accent hover:underline shrink-0"
      >
        View privacy details
        <ArrowRight className="w-3 h-3" />
      </Link>
    </div>
  );
}