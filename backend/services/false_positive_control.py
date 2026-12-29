import re

MIN_CONFIDENCE = 0.65
HIGH_SEVERITY_MIN_AGENTS = 2


class FalsePositiveControl:

    @classmethod
    def validate_evidence(cls, code: str, issue: dict) -> bool:
        """Check if AI's evidence actually exists in the submitted code."""
        evidence = issue.get("evidence", "")
        if not evidence:
            return True

        evidence_clean = evidence.strip().strip('"').strip("'")
        if not evidence_clean:
            return True

        # Check first 30 chars of evidence in code
        snippet = evidence_clean[:30].replace('"', "'")
        return snippet in code or evidence_clean[:20] in code

    @classmethod
    def apply_confidence_threshold(cls, issues: list) -> list:
        """Remove issues below minimum confidence."""
        return [
            i for i in issues
            if i.get("confidence", 0.7) >= MIN_CONFIDENCE
        ]

    @classmethod
    def apply_cross_agent_validation(cls, issues: list) -> list:
        """Boost confidence when corroborated by multiple agents without penalizing domain specialists."""
        for issue in issues:
            agents_count = issue.get("agents_count", 1)
            base_conf = float(issue.get("confidence", 0.7))
            if agents_count >= HIGH_SEVERITY_MIN_AGENTS:
                issue["confidence"] = round(min(0.98, base_conf + 0.1), 2)
                issue["needs_human_review"] = False
            else:
                issue["needs_human_review"] = issue.get("needs_human_review", True)
        return issues

    @classmethod
    def run_local_rules(cls, code: str) -> list:
        """Deterministic patterns that ALWAYS run — catches what AI misses."""
        findings = []

        patterns = [
            {
                "pattern": r"requests\.(?:get|post|put|delete)\s*\([^)\n]*url[^)\n]*\)",
                "title": "Potential SSRF — User-controlled URL",
                "severity": "high",
                "cwe_reference": "CWE-918",
                "agent_name": "local_rules",
                "confidence": 0.8,
                "description": "User input may reach an HTTP request without domain validation.",
                "suggested_fix": "Validate URL scheme and hostname against an explicit allowlist before making requests.",
            },
            {
                "pattern": r"\beval\s*\([^\n]*\)",
                "title": "Code Execution via eval()",
                "severity": "critical",
                "cwe_reference": "CWE-95",
                "agent_name": "local_rules",
                "confidence": 0.9,
                "description": "eval() executes arbitrary code from input.",
                "suggested_fix": "Remove eval(). Use safe parsing like json.loads() or ast.literal_eval().",
            },
            {
                "pattern": r"\bexec\s*\([^\n]*\)",
                "title": "Code Execution via exec()",
                "severity": "critical",
                "cwe_reference": "CWE-95",
                "agent_name": "local_rules",
                "confidence": 0.9,
                "description": "exec() executes arbitrary code from input.",
                "suggested_fix": "Remove exec(). Never execute dynamic code.",
            },
            {
                "pattern": r"subprocess\.(?:call|run|Popen)\s*\([^)\n]*shell\s*=\s*True[^)\n]*\)",
                "title": "Shell Injection via subprocess",
                "severity": "high",
                "cwe_reference": "CWE-78",
                "agent_name": "local_rules",
                "confidence": 0.85,
                "description": "subprocess with shell=True is vulnerable to command injection.",
                "suggested_fix": "Use shell=False and pass arguments as a list.",
            },
            {
                "pattern": r"\.execute\s*\(\s*f['\"][^\n]*",
                "title": "SQL Injection — Formatted Query",
                "severity": "high",
                "cwe_reference": "CWE-89",
                "agent_name": "local_rules",
                "confidence": 0.85,
                "description": "Formatted SQL query with interpolated values.",
                "suggested_fix": "Use parameterized queries.",
            },
            {
                "pattern": r"(?:SELECT|INSERT|UPDATE|DELETE)[^\n;]*\+\s*\w+",
                "title": "SQL Injection — String Concatenation",
                "severity": "high",
                "cwe_reference": "CWE-89",
                "agent_name": "local_rules",
                "confidence": 0.85,
                "description": "SQL query appears to concatenate variables directly into the query string.",
                "suggested_fix": "Use parameterized queries instead of string concatenation.",
            },
        ]

        for rule in patterns:
            for match in re.finditer(rule["pattern"], code, re.IGNORECASE):
                line_num = code.count("\n", 0, match.start()) + 1
                findings.append({
                    "title": rule["title"],
                    "severity": rule["severity"],
                    "cwe_reference": rule["cwe_reference"],
                    "agent_name": rule["agent_name"],
                    "confidence": rule["confidence"],
                    "description": rule["description"],
                    "evidence": match.group(0).strip(),
                    "suggested_fix": rule["suggested_fix"],
                    "line_number": line_num,
                    "needs_human_review": True,
                })

        return findings

    @classmethod
    def merge_local_rules(cls, code: str, issues: list) -> list:
        """Merge deterministic local-rule hints without duplicating existing CWE/line matches."""
        merged = list(issues)
        existing_keys = {
            (i.get("line_number") or i.get("line_start"), i.get("cwe_reference"))
            for i in merged
            if i.get("cwe_reference")
        }
        for finding in cls.run_local_rules(code):
            key = (finding.get("line_number"), finding.get("cwe_reference"))
            if key not in existing_keys:
                merged.append(finding)
                existing_keys.add(key)
        return merged

    @classmethod
    def process(cls, code: str, issues: list, include_local_rules: bool = True) -> list:
        """Main entry point — processes all issues through validation layers."""
        # Step 1: Validate evidence for AI-generated issues
        validated = [
            i for i in issues
            if i.get("agent_name") in ("local_rules", "secret_scanner") or cls.validate_evidence(code, i)
        ]

        # Step 2: Merge deterministic local rules only if not already merged before Verifier
        if include_local_rules:
            validated = cls.merge_local_rules(code, validated)

        # Step 3: Apply confidence threshold
        validated = cls.apply_confidence_threshold(validated)

        # Step 4: Cross-agent corroboration boost
        validated = cls.apply_cross_agent_validation(validated)

        return validated