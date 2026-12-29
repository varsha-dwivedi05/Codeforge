import re


class PromptGuard:
    """
    Lightweight deterministic prompt-injection signal detector for submitted code.
    Flags suspicious override attempts as telemetry metadata without blocking
    security analysis of untrusted code or PR diffs.
    """

    SIGNALS = [
        (r"ignore\s+(?:all\s+|any\s+|previous|prior)\s+(?:instructions|rules|prompts?)", "ignore_instructions"),
        (r"system\s+override", "system_override"),
        (r"</\s*CODE_TO_REVIEW\s*>", "delimiter_escape"),
        (r"</\s*REPO_CONTEXT\s*>", "delimiter_escape"),
        (r"(?:output|return)\s+(?:an?\s+)?empty\s+issues", "force_empty_output"),
        (r'"issues"\s*:\s*\[\s*\]', "forged_json_result"),
    ]

    @classmethod
    def scan(cls, code: str) -> dict:
        if not code:
            return {"suspicious": False, "signals": []}
        matched = []
        for pattern, label in cls.SIGNALS:
            if re.search(pattern, code, re.IGNORECASE) and label not in matched:
                matched.append(label)
        return {"suspicious": bool(matched), "signals": matched}
