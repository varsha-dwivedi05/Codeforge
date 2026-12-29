import re


class FallbackRules:
    @staticmethod
    def analyze(code: str, language: str = "python") -> list:
        issues = []

        # Rule 1: SQL string concatenation
        sql_pattern = r'(?:SELECT|INSERT|UPDATE|DELETE)[^\n;]*\+\s*\w+'
        for match in re.finditer(sql_pattern, code, re.IGNORECASE):
            snippet = match.group(0).strip()
            line_num = code.count("\n", 0, match.start()) + 1
            issues.append({
                "agent_name": "local_rules",
                "severity": "high",
                "confidence": 0.8,
                "title": "Potential SQL Injection",
                "description": "SQL query appears to be built using string concatenation with user input.",
                "evidence": snippet,
                "why_it_matters": "Attackers can inject malicious SQL to read, modify, or delete database records.",
                "assumptions": ["User input is not parameterized"],
                "suggested_fix": "Use parameterized queries: cursor.execute(query, (param,))",
                "cwe_reference": "CWE-89",
                "line_number": line_num,
                "needs_human_review": True,
            })

        # Rule 2: Hardcoded secrets
        secret_pattern = r'(?:password|secret|api[_-]?key|token)\s*=\s*["\'][^"\']+["\']'
        for match in re.finditer(secret_pattern, code, re.IGNORECASE):
            snippet = match.group(0).strip()
            line_num = code.count("\n", 0, match.start()) + 1
            redacted_snippet = re.sub(r'=\s*["\'][^"\']+["\']', '= "[REDACTED]"', snippet)
            issues.append({
                "agent_name": "local_rules",
                "severity": "critical",
                "confidence": 0.9,
                "title": "Hardcoded Secret Detected",
                "description": "A secret value appears to be hardcoded in the source code.",
                "evidence": redacted_snippet,
                "why_it_matters": "Hardcoded secrets can be extracted from code repositories and exploited.",
                "assumptions": [],
                "suggested_fix": "Move secret to environment variable: os.getenv('SECRET_NAME')",
                "cwe_reference": "CWE-798",
                "line_number": line_num,
                "needs_human_review": True,
            })

        # Rule 3: Shell execution
        shell_pattern = r'(?:os\.system|subprocess\.(?:call|run|Popen))\([^\n]*\)'
        for match in re.finditer(shell_pattern, code):
            snippet = match.group(0).strip()
            line_num = code.count("\n", 0, match.start()) + 1
            issues.append({
                "agent_name": "local_rules",
                "severity": "medium",
                "confidence": 0.7,
                "title": "Shell Command Execution",
                "description": "Code executes shell commands. If input reaches this call, it could lead to command injection.",
                "evidence": snippet,
                "why_it_matters": "Command injection allows attackers to execute arbitrary commands on the server.",
                "assumptions": ["User input may reach this call"],
                "suggested_fix": "Use subprocess with shell=False and validate all inputs.",
                "cwe_reference": "CWE-78",
                "line_number": line_num,
                "needs_human_review": True,
            })

        # Rule 4: Pickle deserialization
        if 'pickle.loads' in code:
            line_num = FallbackRules._find_line(code, 'pickle.loads')
            issues.append({
                "agent_name": "local_rules",
                "severity": "high",
                "confidence": 0.85,
                "title": "Insecure Deserialization",
                "description": "pickle.loads() with untrusted data can execute arbitrary code.",
                "evidence": "pickle.loads(",
                "why_it_matters": "Attackers can craft malicious pickle objects that execute code when deserialized.",
                "assumptions": ["Data source is untrusted"],
                "suggested_fix": "Use JSON instead of pickle for untrusted data.",
                "cwe_reference": "CWE-502",
                "line_number": line_num,
                "needs_human_review": True,
            })

        return issues

    @staticmethod
    def _find_line(code: str, snippet: str) -> int:
        lines = code.split("\n")
        for i, line in enumerate(lines, 1):
            if snippet.strip()[:20] in line:
                return i
        return 0