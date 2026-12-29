import re
from typing import List, Tuple


class RepoContextBuilder:
    """Lightweight cross-file context builder (zero ML dependencies).

    Extracts symbol/import references from primary files and ranks supporting
    repository files so AI agents receive relevant cross-file context.
    """

    IMPORT_RE = re.compile(
        r"(?:from\s+([\w\.]+)\s+import|import\s+([\w\.]+)|require\(['\"]([^'\"]+)['\"]\)|from\s+['\"]([^'\"]+)['\"])"
    )
    WORD_RE = re.compile(r"[A-Za-z_][A-Za-z0-9_]{3,}")
    HIGH_SIGNAL_PATHS = (
        "auth", "security", "permission", "middleware", "db", "database",
        "model", "schema", "route", "api", "service", "config", "secret",
    )

    @classmethod
    def prioritize_files(cls, files: List[dict], max_primary: int = 6) -> Tuple[List[dict], List[dict]]:
        """Split repo files into high-signal primary files to review and supporting files for context."""
        def score_file(f: dict) -> tuple:
            path = (f.get("path") or "").lower().replace("\\", "/")
            parts = path.split("/")
            filename = parts[-1]
            is_test = (
                any(p in ("test", "tests", "__tests__", "spec", "specs") for p in parts[:-1])
                or filename.startswith("test_")
                or ".test." in filename
                or ".spec." in filename
                or filename.endswith("_test.py")
            )
            is_example = any(p in ("example", "examples", "docs", "demo", "demos") for p in parts[:-1])
            signal_hits = sum(1 for kw in cls.HIGH_SIGNAL_PATHS if kw in path)
            is_entry = any(name in filename for name in ("main.", "app.", "index.", "server."))
            size = len(f.get("content") or "")
            return (2 if is_test else (1 if is_example else 0), -signal_hits, 0 if is_entry else 1, -min(size, 6000))

        ranked = sorted(files, key=score_file)
        return ranked[:max_primary], ranked[max_primary:]

    @classmethod
    def build_context(
        cls,
        primary_files: List[dict],
        supporting_files: List[dict],
        max_context_files: int = 4,
        max_chars: int = 4500,
    ) -> Tuple[str, List[str]]:
        """Select the most relevant supporting files based on imports and shared identifiers."""
        if not supporting_files:
            return "", []

        primary_text = "\n".join(f.get("content", "") for f in primary_files)
        imported_tokens = set()
        for match in cls.IMPORT_RE.findall(primary_text):
            for group in match:
                if group:
                    for part in re.split(r"[./\\]", group):
                        if len(part) >= 3:
                            imported_tokens.add(part.lower())

        primary_words = {w.lower() for w in cls.WORD_RE.findall(primary_text)}

        scored = []
        for f in supporting_files:
            path = (f.get("path") or "").lower()
            content = f.get("content", "")
            path_stem = path.rsplit("/", 1)[-1].rsplit(".", 1)[0]

            score = 0
            if path_stem in imported_tokens:
                score += 10
            for kw in cls.HIGH_SIGNAL_PATHS:
                if kw in path:
                    score += 3

            support_words = {w.lower() for w in cls.WORD_RE.findall(content[:2500])}
            score += min(len(primary_words & support_words), 15)

            if score > 0:
                scored.append((score, f))

        scored.sort(key=lambda x: -x[0])

        context_parts = []
        used_files = []
        total_chars = 0

        for _, f in scored[:max_context_files]:
            snippet = (f.get("content") or "")[:1200]
            block = f"--- Supporting File: {f.get('path')} ---\n{snippet}"
            if total_chars + len(block) > max_chars:
                break
            context_parts.append(block)
            used_files.append(f.get("path", "unknown"))
            total_chars += len(block)

        return "\n\n".join(context_parts), used_files
