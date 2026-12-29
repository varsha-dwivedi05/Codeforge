import time
from concurrent.futures import ThreadPoolExecutor, TimeoutError as FuturesTimeout
from .security_agent import SecurityAgent
from .performance_agent import PerformanceAgent
from .quality_agent import QualityAgent
from .logic_agent import LogicAgent
from .verifier_agent import VerifierAgent
from services.fallback_rules import FallbackRules
from services.false_positive_control import FalsePositiveControl
from services.ast_checker import ASTChecker
from services.prompt_guard import PromptGuard
from utils.deduplicator import deduplicate_issues
from config import get_settings

settings = get_settings()
AGENT_TIMEOUT = max(20, settings.AI_TIMEOUT_SECONDS)


class AgentOrchestrator:
    def __init__(self):
        self.security_agent = SecurityAgent()
        self.performance_agent = PerformanceAgent()
        self.quality_agent = QualityAgent()
        self.logic_agent = LogicAgent()
        self.verifier_agent = VerifierAgent()

    def run_review(
        self,
        code: str,
        language: str = "python",
        intent: str = "",
        context: str = "",
        enable_verifier: bool = True,
    ) -> dict:
        start_time = time.time()
        agent_results = {}
        completed_agents = []
        failed_agents = []

        executor = ThreadPoolExecutor(max_workers=4)
        try:
            futures = {
                "security": executor.submit(self.security_agent.analyze, code, language, context),
                "performance": executor.submit(self.performance_agent.analyze, code, language, context),
                "quality": executor.submit(self.quality_agent.analyze, code, language, context),
                "logic": executor.submit(self.logic_agent.analyze, code, language, intent, context),
            }

            for name, future in futures.items():
                try:
                    result = future.result(timeout=AGENT_TIMEOUT)
                    agent_results[name] = result
                    if result.get("status") == "completed":
                        completed_agents.append(name)
                    else:
                        failed_agents.append(name)
                except FuturesTimeout:
                    future.cancel()
                    agent_results[name] = {"status": "failed", "issues": [], "error": "Timeout"}
                    failed_agents.append(name)
                except Exception as e:
                    agent_results[name] = {"status": "failed", "issues": [], "error": str(e)}
                    failed_agents.append(name)
        finally:
            executor.shutdown(wait=False, cancel_futures=True)

        all_issues = []
        all_attack_chains = []

        for name, result in agent_results.items():
            if result.get("status") == "completed":
                for issue in result.get("issues", []):
                    issue["agent_name"] = name
                    all_issues.append(issue)
                all_attack_chains.extend(result.get("attack_chains", []))

        if not all_issues and not completed_agents:
            all_issues = FallbackRules.analyze(code, language)
            ai_enabled = False
        else:
            ai_enabled = len(completed_agents) > 0

        # Merge deterministic static checks (AST + local rules) BEFORE deduplication & Critic
        prompt_guard_report = PromptGuard.scan(code)
        agent_results["prompt_guard"] = prompt_guard_report
        all_issues.extend(ASTChecker.analyze(code, language))
        all_issues = FalsePositiveControl.merge_local_rules(code, all_issues)
        deduplicated = deduplicate_issues(all_issues)

        severity_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
        deduplicated.sort(key=lambda x: severity_order.get(x.get("severity", "low"), 4))

        verifier_stats = {"status": "skipped", "reviewed": 0, "verified": 0, "uncertain": 0, "dismissed": 0}
        if enable_verifier and ai_enabled and deduplicated:
            deduplicated, verifier_stats = self.verifier_agent.verify(
                code=code,
                issues=deduplicated,
                language=language,
                context=context,
            )
            deduplicated.sort(key=lambda x: severity_order.get(x.get("severity", "low"), 4))
        agent_results["verifier"] = verifier_stats

        # Aggregate telemetry across specialist agents + verifier
        provider_counts = {}
        total_tokens = prompt_tokens = completion_tokens = fallbacks = call_count = 0
        for st in agent_results.values():
            if not isinstance(st, dict):
                continue
            tel = st.get("telemetry")
            if isinstance(tel, dict):
                call_count += 1
                prov = tel.get("provider", "unknown")
                provider_counts[prov] = provider_counts.get(prov, 0) + 1
                total_tokens += int(tel.get("total_tokens", 0) or 0)
                prompt_tokens += int(tel.get("prompt_tokens", 0) or 0)
                completion_tokens += int(tel.get("completion_tokens", 0) or 0)
                if tel.get("fallback_triggered"):
                    fallbacks += 1

        telemetry_summary = {
            "llm_calls": call_count,
            "prompt_tokens": prompt_tokens,
            "completion_tokens": completion_tokens,
            "total_tokens": total_tokens,
            "fallbacks": fallbacks,
            "providers": provider_counts,
        }
        agent_results["telemetry"] = telemetry_summary

        coverage = round(len(completed_agents) / 4 * 100) if ai_enabled else 0
        processing_time = int((time.time() - start_time) * 1000)

        return {
            "issues": deduplicated,
            "attack_chains": all_attack_chains,
            "agent_statuses": agent_results,
            "completed_agents": completed_agents,
            "failed_agents": failed_agents,
            "verifier_summary": verifier_stats,
            "telemetry": telemetry_summary,
            "coverage": coverage,
            "ai_enabled": ai_enabled,
            "processing_time_ms": processing_time,
        }


orchestrator = AgentOrchestrator()
