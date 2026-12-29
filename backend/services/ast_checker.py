import ast


class ASTChecker:
    """
    Zero-dependency Python AST static analyzer catching high-precision issues
    before deduplication and Critic verification. Never fails on syntax errors
    or non-Python languages.
    """

    @staticmethod
    def _line_text(lines: list[str], lineno: int) -> str:
        if 1 <= lineno <= len(lines):
            return lines[lineno - 1].strip()
        return ""

    @classmethod
    def _call_name(cls, node: ast.Call) -> str:
        if isinstance(node.func, ast.Name):
            return node.func.id
        if isinstance(node.func, ast.Attribute) and isinstance(node.func.value, ast.Name):
            return f"{node.func.value.id}.{node.func.attr}"
        if isinstance(node.func, ast.Attribute):
            return node.func.attr
        return ""

    @classmethod
    def analyze(cls, code: str, language: str = "python") -> list[dict]:
        if (language or "").lower() not in ("python", "py") or not code:
            return []

        try:
            tree = ast.parse(code)
        except SyntaxError:
            return []

        lines = code.splitlines()
        findings: list[dict] = []

        for node in ast.walk(tree):
            if isinstance(node, ast.Call):
                name = cls._call_name(node)
                ev = cls._line_text(lines, getattr(node, "lineno", 1))

                if name in ("eval", "exec"):
                    findings.append({
                        "agent_name": "ast_checker",
                        "title": f"Dynamic code execution via {name}()",
                        "severity": "critical",
                        "confidence": 0.92,
                        "description": f"Calling {name}() executes arbitrary Python code and can lead to remote code execution if input is untrusted.",
                        "evidence": ev,
                        "why_it_matters": "Attackers controlling input can execute arbitrary OS commands or access secrets.",
                        "suggested_fix": "Use json.loads() or ast.literal_eval() for data parsing instead of dynamic execution.",
                        "cwe_reference": "CWE-95",
                        "line_number": node.lineno,
                        "needs_human_review": True,
                    })
                elif name in ("subprocess.run", "subprocess.call", "subprocess.Popen"):
                    shell_true = any(
                        kw.arg == "shell"
                        and isinstance(kw.value, ast.Constant)
                        and kw.value.value is True
                        for kw in node.keywords
                    )
                    if shell_true:
                        findings.append({
                            "agent_name": "ast_checker",
                            "title": "Shell execution via subprocess(..., shell=True)",
                            "severity": "high",
                            "confidence": 0.9,
                            "description": "Running subprocess with shell=True invokes a shell interpreter and risks command injection.",
                            "evidence": ev,
                            "why_it_matters": "Shell metacharacters in arguments can run unintended commands.",
                            "suggested_fix": "Pass arguments as a list with shell=False.",
                            "cwe_reference": "CWE-78",
                            "line_number": node.lineno,
                            "needs_human_review": True,
                        })
                elif name in ("pickle.loads", "pickle.load"):
                    findings.append({
                        "agent_name": "ast_checker",
                        "title": f"Unsafe deserialization via {name}()",
                        "severity": "high",
                        "confidence": 0.88,
                        "description": "Unpickling untrusted data allows arbitrary code execution during object reconstruction.",
                        "evidence": ev,
                        "why_it_matters": "Crafted payloads trigger arbitrary code immediately on load.",
                        "suggested_fix": "Use json.loads() or another safe serialization format.",
                        "cwe_reference": "CWE-502",
                        "line_number": node.lineno,
                        "needs_human_review": True,
                    })
                elif name == "yaml.load":
                    uses_safe_loader = any(
                        kw.arg == "Loader"
                        and isinstance(kw.value, ast.Attribute)
                        and kw.value.attr == "SafeLoader"
                        for kw in node.keywords
                    ) or any(
                        kw.arg == "Loader"
                        and isinstance(kw.value, ast.Name)
                        and kw.value.id == "SafeLoader"
                        for kw in node.keywords
                    )
                    if not uses_safe_loader:
                        findings.append({
                            "agent_name": "ast_checker",
                            "title": "Unsafe YAML deserialization via yaml.load()",
                            "severity": "high",
                            "confidence": 0.88,
                            "description": "yaml.load() without SafeLoader can instantiate arbitrary Python objects.",
                            "evidence": ev,
                            "why_it_matters": "Untrusted YAML files can execute arbitrary code.",
                            "suggested_fix": "yaml.safe_load(data)",
                            "cwe_reference": "CWE-502",
                            "line_number": node.lineno,
                            "needs_human_review": True,
                        })
                elif name in ("hashlib.md5", "hashlib.sha1"):
                    findings.append({
                        "agent_name": "ast_checker",
                        "title": f"Weak cryptographic hash ({name})",
                        "severity": "medium",
                        "confidence": 0.8,
                        "description": f"{name} is cryptographically weak and vulnerable to collision attacks.",
                        "evidence": ev,
                        "why_it_matters": "Weak hashes should not protect passwords, signatures, or integrity checks.",
                        "suggested_fix": "Use hashlib.sha256() for integrity or bcrypt/Argon2 for passwords.",
                        "cwe_reference": "CWE-328",
                        "line_number": node.lineno,
                        "needs_human_review": True,
                    })

            elif isinstance(node, ast.ExceptHandler) and node.type is None:
                findings.append({
                    "agent_name": "ast_checker",
                    "title": "Bare except clause swallows all exceptions",
                    "severity": "low",
                    "confidence": 0.85,
                    "description": "A bare `except:` catches KeyboardInterrupt, SystemExit, and unexpected errors silently.",
                    "evidence": cls._line_text(lines, node.lineno),
                    "why_it_matters": "Hides real failures and makes debugging difficult.",
                    "suggested_fix": "except Exception as exc:",
                    "cwe_reference": "CWE-396",
                    "line_number": node.lineno,
                    "needs_human_review": False,
                })

            elif isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                for default in node.args.defaults + node.args.kw_defaults:
                    if isinstance(default, (ast.List, ast.Dict, ast.Set)):
                        findings.append({
                            "agent_name": "ast_checker",
                            "title": f"Mutable default argument in {node.name}()",
                            "severity": "medium",
                            "confidence": 0.86,
                            "description": "Default list/dict/set arguments are shared across all calls to the function.",
                            "evidence": cls._line_text(lines, node.lineno),
                            "why_it_matters": "State leaks unexpectedly between separate invocations.",
                            "suggested_fix": "Use None as the default and initialize the collection inside the function body.",
                            "cwe_reference": "CWE-362",
                            "line_number": node.lineno,
                            "needs_human_review": False,
                        })
                        break

        return findings
