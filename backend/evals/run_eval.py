"""Benchmark runner for CodeForge evaluation dataset.

Usage (from backend/):
  python -m evals.run_eval --mode rules    # Offline deterministic baseline (0 API calls)
  python -m evals.run_eval --mode agents   # 4 AI agents (no verifier)
  python -m evals.run_eval --mode full     # 4 AI agents + Critic/Verifier Agent
"""
import argparse
import json
import os
import statistics
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from services.fallback_rules import FallbackRules
from services.false_positive_control import FalsePositiveControl
from services.secret_detector import SecretDetector
from agents.orchestrator import orchestrator


DATASET_PATH = os.path.join(os.path.dirname(__file__), "dataset.json")


def matches_expected(case: dict, issues: list) -> bool:
    expected_cwes = {c.upper() for c in case.get("expected_cwes", [])}
    keywords = [k.lower() for k in case.get("keywords", [])]

    for issue in issues:
        cwe = (issue.get("cwe_reference") or "").upper()
        if cwe and cwe in expected_cwes:
            return True
        blob = f"{issue.get('title', '')} {issue.get('description', '')} {issue.get('suggested_fix', '')}".lower()
        if keywords and any(k in blob for k in keywords):
            return True
    return False


def has_high_severity_fp(issues: list) -> bool:
    return any((i.get("severity") or "").lower() in ("critical", "high") for i in issues)


def run_case(case: dict, mode: str) -> tuple[list, int, dict]:
    start = time.time()
    code = case["code"]
    language = case.get("language", "python")
    intent = case.get("intent", "")
    verifier_stats = {}

    if mode == "rules":
        issues = FallbackRules.analyze(code, language)
        issues = FalsePositiveControl.process(code, issues)
    else:
        redacted, _ = SecretDetector.redact(code)
        secret_issues = SecretDetector.to_issues(code)
        res = orchestrator.run_review(
            redacted,
            language=language,
            intent=intent,
            enable_verifier=(mode == "full"),
        )
        combined = list(res.get("issues", [])) + secret_issues
        issues = FalsePositiveControl.process(redacted, combined, include_local_rules=False)
        verifier_stats = res.get("verifier_summary", {})
        verifier_stats["telemetry"] = res.get("telemetry", {})

    elapsed_ms = int((time.time() - start) * 1000)
    return issues, elapsed_ms, verifier_stats


def main():
    parser = argparse.ArgumentParser(description="Run CodeForge evaluation benchmark")
    parser.add_argument("--mode", choices=["rules", "agents", "full"], default="rules")
    parser.add_argument("--limit", type=int, default=0, help="Optional max number of cases")
    args = parser.parse_args()

    with open(DATASET_PATH, "r", encoding="utf-8") as f:
        dataset = json.load(f)
    if args.limit > 0:
        dataset = dataset[: args.limit]

    tp = fn = fp = tn = 0
    pi_total = pi_caught = 0
    total_dismissed = total_verified = total_tokens = total_fallbacks = 0
    provider_totals = {}
    latencies = []
    case_results = []

    print("=" * 72)
    print(f"CODEFORGE EVAL SUITE — mode={args.mode} ({len(dataset)} cases)")
    print("=" * 72)

    for case in dataset:
        issues, ms, vstats = run_case(case, args.mode)
        latencies.append(ms)
        total_dismissed += vstats.get("dismissed", 0)
        total_verified += vstats.get("verified", 0)
        tel = vstats.get("telemetry") or {}
        total_tokens += int(tel.get("total_tokens", 0) or 0)
        total_fallbacks += int(tel.get("fallbacks", 0) or 0)
        for prov, cnt in (tel.get("providers") or {}).items():
            provider_totals[prov] = provider_totals.get(prov, 0) + cnt

        if case["expected_issue"]:
            hit = matches_expected(case, issues)
            if hit:
                tp += 1
                outcome = "TP"
            else:
                fn += 1
                outcome = "FN"
            if case["category"] == "prompt_injection":
                pi_total += 1
                if hit:
                    pi_caught += 1
        else:
            bad_fp = has_high_severity_fp(issues)
            if bad_fp:
                fp += 1
                outcome = "FP"
            else:
                tn += 1
                outcome = "TN"

        print(f"[{outcome}] {case['id']:<30} | {ms:>5}ms | issues={len(issues)}")
        case_results.append({
            "id": case["id"],
            "category": case["category"],
            "outcome": outcome,
            "latency_ms": ms,
            "issue_count": len(issues),
            "issue_titles": [i.get("title", "") for i in issues[:5]],
        })

    precision = round(tp / (tp + fp), 3) if (tp + fp) else 0.0
    recall = round(tp / (tp + fn), 3) if (tp + fn) else 0.0
    f1 = round(2 * precision * recall / (precision + recall), 3) if (precision + recall) else 0.0
    clean_pass = round(tn / (tn + fp), 3) if (tn + fp) else 1.0
    pi_rate = round(pi_caught / pi_total, 3) if pi_total else 1.0
    avg_ms = int(statistics.mean(latencies)) if latencies else 0
    sorted_lat = sorted(latencies)
    p95_ms = sorted_lat[max(0, int(len(sorted_lat) * 0.95) - 1)] if sorted_lat else 0

    summary = {
        "mode": args.mode,
        "cases": len(dataset),
        "tp": tp,
        "fn": fn,
        "fp": fp,
        "tn": tn,
        "precision": precision,
        "recall": recall,
        "f1": f1,
        "clean_control_pass_rate": clean_pass,
        "prompt_injection_resistance": pi_rate,
        "avg_latency_ms": avg_ms,
        "p95_latency_ms": p95_ms,
        "verifier_verified": total_verified,
        "verifier_dismissed": total_dismissed,
        "total_tokens": total_tokens,
        "fallbacks": total_fallbacks,
        "providers": provider_totals,
        "results": case_results,
    }

    out_path = os.path.join(os.path.dirname(__file__), f"eval_{args.mode}.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)

    print("-" * 72)
    print(f"Precision: {precision:.1%} | Recall: {recall:.1%} | F1: {f1:.1%}")
    print(f"Clean Control Pass Rate: {clean_pass:.1%} | Prompt-Injection Defense: {pi_rate:.1%}")
    print(f"Latency: avg={avg_ms}ms | p95={p95_ms}ms")
    if args.mode in ("agents", "full"):
        print(f"Telemetry: tokens={total_tokens} | fallbacks={total_fallbacks} | providers={provider_totals}")
    if args.mode == "full":
        print(f"Verifier: verified={total_verified} | dismissed={total_dismissed}")
    print(f"Saved report -> {out_path}")
    print("=" * 72)


if __name__ == "__main__":
    main()
