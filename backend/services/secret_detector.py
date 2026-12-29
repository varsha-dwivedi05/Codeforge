import re


class SecretDetector:
    PATTERNS = [
        (r'sk-[a-zA-Z0-9]{20,}', 'OpenAI API Key'),
        (r'sk_(?:live|test)_[a-zA-Z0-9]{16,}', 'Stripe API Key'),
        (r'gsk_[a-zA-Z0-9]{20,}', 'Groq API Key'),
        (r'hf_[a-zA-Z0-9]{20,}', 'HuggingFace Token'),
        (r'xox[baprs]-[a-zA-Z0-9\-]{16,}', 'Slack Token'),
        (r'AKIA[0-9A-Z]{16}', 'AWS Access Key'),
        (r'AIza[0-9A-Za-z\-_]{35}', 'Google API Key'),
        (r'ghp_[a-zA-Z0-9]{36}', 'GitHub Token'),
        (r'github_pat_[a-zA-Z0-9_]{22,}', 'GitHub Fine-Grained Token'),
        (r'eyJ[A-Za-z0-9\-_]{10,}\.eyJ[A-Za-z0-9\-_]{10,}\.[A-Za-z0-9\-_]{10,}', 'JWT Token'),
        (r'-----BEGIN (RSA |EC |DSA )?PRIVATE KEY-----', 'Private Key'),
        (r'password\s*=\s*["\'][^"\']+["\']', 'Hardcoded Password'),
        (r'secret\s*=\s*["\'][^"\']+["\']', 'Hardcoded Secret'),
        (r'api[_-]?key\s*=\s*["\'][^"\']+["\']', 'Hardcoded API Key'),
        (r'token\s*=\s*["\'][^"\']+["\']', 'Hardcoded Token'),
        (r'mongodb(\+srv)?://[^\s]+', 'MongoDB URI'),
        (r'postgres(ql)?://[^\s]+', 'PostgreSQL URI'),
        (r'mysql://[^\s]+', 'MySQL URI'),
    ]

    @classmethod
    def detect(cls, code: str) -> list:
        findings = []
        seen = set()
        for pattern, name in cls.PATTERNS:
            for match in re.finditer(pattern, code, re.IGNORECASE):
                raw_value = match.group(0)
                if raw_value in seen:
                    continue
                seen.add(raw_value)
                preview = raw_value[:12] + "..." if len(raw_value) > 12 else raw_value
                findings.append({
                    "type": name,
                    "value": preview,
                    "start": match.start(),
                    "end": match.end(),
                })
        return findings

    @classmethod
    def to_issues(cls, code: str) -> list:
        """Convert detected secrets into safe CWE-798 findings without exposing secret values."""
        issues = []
        seen = set()
        for pattern, name in cls.PATTERNS:
            for match in re.finditer(pattern, code, re.IGNORECASE):
                raw_value = match.group(0)
                if raw_value in seen:
                    continue
                seen.add(raw_value)
                line_num = code.count("\n", 0, match.start()) + 1
                issues.append({
                    "agent_name": "secret_scanner",
                    "severity": "critical",
                    "confidence": 0.95,
                    "title": f"Hardcoded {name} Detected",
                    "description": f"A potential {name.lower()} was detected in source code and automatically redacted before external AI analysis.",
                    "evidence": f"[REDACTED:{name}]",
                    "why_it_matters": "Hardcoded credentials committed to repositories can be extracted and abused by attackers.",
                    "assumptions": [],
                    "suggested_fix": "Remove the hardcoded value from source code, rotate the credential, and load it from an environment variable or secret manager.",
                    "cwe_reference": "CWE-798",
                    "line_number": line_num,
                    "needs_human_review": True,
                })
        return issues

    @classmethod
    def redact(cls, code: str) -> tuple:
        findings = cls.detect(code)
        if not findings:
            return code, []

        # Collect full spans across all patterns and replace from end to start
        spans = []
        for pattern, name in cls.PATTERNS:
            for match in re.finditer(pattern, code, re.IGNORECASE):
                spans.append((match.start(), match.end(), name))

        # Sort and merge overlapping spans
        spans.sort(key=lambda s: (s[0], -s[1]))
        merged = []
        for start, end, name in spans:
            if not merged or start > merged[-1][1]:
                merged.append([start, end, name])
            else:
                merged[-1][1] = max(merged[-1][1], end)

        redacted = code
        for start, end, name in reversed(merged):
            redacted = f"{redacted[:start]}[REDACTED:{name}]{redacted[end:]}"

        return redacted, [{"type": f["type"], "value": f["value"]} for f in findings]