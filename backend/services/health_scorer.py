class HealthScorer:
    SEVERITY_WEIGHTS = {
        "critical": 25,
        "high": 15,
        "medium": 8,
        "low": 3,
    }

    # Decay factors — each subsequent issue of same severity hurts less
    DECAY_FACTORS = {
        "critical": [1.0, 0.7, 0.5, 0.3],
        "high": [1.0, 0.7, 0.5, 0.3],
        "medium": [1.0, 0.75, 0.5, 0.3],
        "low": [1.0, 0.75, 0.5, 0.3],
    }

    MIN_SCORE = 10

    @classmethod
    def calculate(cls, issues: list) -> float:
        if not issues:
            return 100.0

        # Count issues by severity
        severity_counts = {"critical": 0, "high": 0, "medium": 0, "low": 0}
        for issue in issues:
            sev = issue.get("severity", "low")
            if sev in severity_counts:
                severity_counts[sev] += 1

        # Calculate penalty with logarithmic decay
        total_penalty = 0
        for severity, count in severity_counts.items():
            weight = cls.SEVERITY_WEIGHTS.get(severity, 3)
            decay_factors = cls.DECAY_FACTORS.get(severity, [1.0, 0.7, 0.5, 0.3])

            for i in range(count):
                decay = decay_factors[i] if i < len(decay_factors) else 0.25
                total_penalty += weight * decay

        # Logarithmic damping for large issue counts
        import math
        if len(issues) > 5:
            total_penalty = total_penalty * (1 / (1 + 0.1 * math.log(len(issues))))

        score = 100 - total_penalty
        return round(max(cls.MIN_SCORE, min(100.0, score)), 1)

    @classmethod
    def get_breakdown(cls, issues: list) -> dict:
        scores = {"security": 100.0, "performance": 100.0, "quality": 100.0, "logic": 100.0}

        agent_type_map = {
            "security": "security",
            "performance": "performance",
            "quality": "quality",
            "logic": "logic",
        }

        # Group issues by agent
        agent_issues = {"security": [], "performance": [], "quality": [], "logic": []}
        for issue in issues:
            agent = issue.get("agent_name", "")
            mapped = agent_type_map.get(agent)
            if mapped:
                agent_issues[mapped].append(issue)

        # Calculate score for each agent
        for agent, agent_issue_list in agent_issues.items():
            if agent_issue_list:
                scores[agent] = cls.calculate(agent_issue_list)

        scores["overall"] = cls.calculate(issues)
        return scores