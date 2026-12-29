import asyncio
import base64
from typing import Dict, List, Optional
from urllib.parse import urlparse
import httpx
from config import get_settings

settings = get_settings()


class GitHubService:
    BASE_URL = "https://api.github.com"
    ALLOWED_HOSTS = {"github.com", "www.github.com"}
    IGNORED_PARTS = (
        "node_modules/", ".venv/", "venv/", "__pycache__/", ".git/",
        "dist/", "build/", ".next/", "coverage/", "vendor/",
    )
    ALLOWED_EXTENSIONS = {
        ".py": "python",
        ".js": "javascript",
        ".ts": "typescript",
        ".jsx": "javascript",
        ".tsx": "typescript",
        ".java": "java",
        ".go": "go",
        ".rb": "ruby",
        ".php": "php",
        ".c": "c",
        ".cpp": "cpp",
        ".rs": "rust",
    }

    @classmethod
    def validate_url(cls, url: str) -> bool:
        try:
            parsed = urlparse(url.strip())
            return parsed.hostname in cls.ALLOWED_HOSTS and parsed.scheme == "https"
        except Exception:
            return False

    @classmethod
    def _headers(cls) -> Dict[str, str]:
        headers = {
            "Accept": "application/vnd.github+json",
            "User-Agent": "CodeForge-Reviewer",
        }
        if settings.GITHUB_TOKEN:
            headers["Authorization"] = f"Bearer {settings.GITHUB_TOKEN}"
        return headers

    @classmethod
    def parse_pr_url(cls, url: str) -> Optional[tuple[str, int]]:
        """Parse https://github.com/owner/repo/pull/123 -> ('owner/repo', 123)."""
        if not cls.validate_url(url):
            return None
        parsed = urlparse(url.strip())
        parts = [p for p in parsed.path.strip("/").split("/") if p]
        if len(parts) >= 4 and parts[2] in ("pull", "pulls") and parts[3].isdigit():
            return f"{parts[0]}/{parts[1]}", int(parts[3])
        return None

    @classmethod
    def extract_changed_code_from_diff(
        cls,
        diff_text: str,
        max_files: int = 8,
        max_chars: int = 8000,
    ) -> dict:
        """Parse unified diff with unidiff and extract only added/changed code hunks."""
        from unidiff import PatchSet

        patch = PatchSet(diff_text)
        changed_files = []
        skipped_files = []

        for patched_file in patch:
            if patched_file.is_removed_file:
                skipped_files.append(patched_file.path)
                continue
            path = patched_file.path
            if not cls._is_code_file(path):
                skipped_files.append(path)
                continue

            hunks_text = []
            added_lines = 0
            for hunk in patched_file:
                hunks_text.append(f"@@ -{hunk.source_start},{hunk.source_length} +{hunk.target_start},{hunk.target_length} @@")
                for line in hunk:
                    if line.is_added:
                        added_lines += 1
                        hunks_text.append(f"+{line.value.rstrip()}")
                    elif line.is_context:
                        hunks_text.append(f" {line.value.rstrip()}")

            if added_lines > 0:
                changed_files.append({
                    "path": path,
                    "language": cls._detect_language(path),
                    "added_lines": added_lines,
                    "diff_snippet": "\n".join(hunks_text),
                })

        # Prioritize high-signal source files over tests/examples
        changed_files.sort(key=lambda f: cls._path_priority(f["path"]))
        selected = changed_files[:max_files]

        blocks = []
        total_chars = 0
        included_paths = []
        for f in selected:
            block = f"// ===== PR FILE: {f['path']} (+{f['added_lines']} lines) =====\n{f['diff_snippet'][:2000]}"
            if total_chars + len(block) > max_chars and blocks:
                break
            blocks.append(block)
            included_paths.append(f["path"])
            total_chars += len(block)

        primary_lang = selected[0]["language"] if selected else "multi"
        return {
            "code": "\n\n".join(blocks),
            "primary_language": primary_lang,
            "files_analyzed": included_paths,
            "total_changed_code_files": len(changed_files),
            "skipped_files": len(skipped_files),
        }

    @classmethod
    async def fetch_pr_diff(cls, pr_url: str) -> dict:
        parsed = cls.parse_pr_url(pr_url)
        if not parsed:
            return {"error": "Invalid GitHub PR URL. Use https://github.com/owner/repo/pull/123"}

        repo_path, pr_number = parsed
        try:
            async with httpx.AsyncClient(
                timeout=20,
                follow_redirects=True,
                headers=cls._headers(),
            ) as client:
                meta_resp = await client.get(f"{cls.BASE_URL}/repos/{repo_path}/pulls/{pr_number}")
                if meta_resp.status_code == 404:
                    return {"error": "Pull Request not found or repository is private"}
                if meta_resp.status_code == 403:
                    return {"error": "GitHub API rate limit exceeded. Check GITHUB_TOKEN."}
                if meta_resp.status_code != 200:
                    return {"error": f"GitHub API returned status {meta_resp.status_code}"}

                meta = meta_resp.json()
                diff_headers = {**cls._headers(), "Accept": "application/vnd.github.v3.diff"}
                diff_resp = await client.get(
                    f"{cls.BASE_URL}/repos/{repo_path}/pulls/{pr_number}",
                    headers=diff_headers,
                )
                if diff_resp.status_code != 200:
                    return {"error": f"Failed to fetch PR diff (status {diff_resp.status_code})"}

                extracted = cls.extract_changed_code_from_diff(diff_resp.text)
                if not extracted["code"]:
                    return {"error": "No supported source code additions found in this PR diff"}

                return {
                    "repo_name": repo_path,
                    "repo_url": f"https://github.com/{repo_path}",
                    "pr_number": pr_number,
                    "pr_title": meta.get("title") or f"PR #{pr_number}",
                    "pr_body": (meta.get("body") or "")[:1000],
                    "pr_url": f"https://github.com/{repo_path}/pull/{pr_number}",
                    "base_branch": (meta.get("base") or {}).get("ref", "main"),
                    "head_branch": (meta.get("head") or {}).get("ref", ""),
                    **extracted,
                }
        except Exception as e:
            print(f"GitHub PR fetch error: {e}")
            return {"error": "Failed to fetch Pull Request diff from GitHub"}

    @classmethod
    async def fetch_repo_with_metadata(
        cls,
        repo_url: str,
        max_files: int = 25,
        max_file_size: int = 100000,
    ) -> dict:
        if not cls.validate_url(repo_url):
            return {"error": "Invalid GitHub URL. Use https://github.com/owner/repo", "files": []}

        repo_path = cls._extract_repo_path(repo_url)
        if not repo_path:
            return {"error": "Could not parse owner/repo from URL", "files": []}

        try:
            async with httpx.AsyncClient(
                timeout=20,
                follow_redirects=False,
                headers=cls._headers(),
            ) as client:
                repo_resp = await client.get(f"{cls.BASE_URL}/repos/{repo_path}")
                if repo_resp.status_code == 404:
                    return {"error": "Repository not found or is private", "files": []}
                if repo_resp.status_code == 403:
                    return {"error": "GitHub API rate limit exceeded. Configure GITHUB_TOKEN for higher limits.", "files": []}
                if repo_resp.status_code != 200:
                    return {"error": f"GitHub API returned status {repo_resp.status_code}", "files": []}

                repo_info = repo_resp.json()
                default_branch = repo_info.get("default_branch", "main")
                repo_name = repo_info.get("full_name", repo_path)

                tree = await cls._fetch_tree(client, repo_path, default_branch)
                if not tree:
                    return {"error": "Could not read repository file tree", "files": []}

                code_paths = []
                for item in tree:
                    path = item.get("path", "")
                    if (
                        item.get("type") == "blob"
                        and cls._is_code_file(path)
                        and item.get("size", 0) <= max_file_size
                    ):
                        code_paths.append(path)

                # Prefer higher-signal paths before fetching contents
                code_paths.sort(key=cls._path_priority)
                selected_paths = code_paths[:max_files]

                semaphore = asyncio.Semaphore(6)

                async def fetch_one(file_path: str):
                    async with semaphore:
                        content = await cls._fetch_file_content(client, repo_path, file_path, default_branch)
                        if content:
                            return {
                                "path": file_path,
                                "content": content,
                                "language": cls._detect_language(file_path),
                            }
                        return None

                fetched = await asyncio.gather(*(fetch_one(p) for p in selected_paths))
                files = [f for f in fetched if f is not None]

                return {
                    "repo_name": repo_name,
                    "repo_url": f"https://github.com/{repo_name}",
                    "description": repo_info.get("description") or "",
                    "default_branch": default_branch,
                    "primary_language": (repo_info.get("language") or "python").lower(),
                    "total_code_files": len(code_paths),
                    "files": files,
                }
        except Exception as e:
            print(f"GitHub fetch error: {e}")
            return {"error": "Failed to fetch repository from GitHub", "files": []}

    @classmethod
    async def fetch_repo_files(cls, repo_url: str, max_files: int = 25, max_file_size: int = 100000) -> List[dict]:
        data = await cls.fetch_repo_with_metadata(repo_url, max_files=max_files, max_file_size=max_file_size)
        return data.get("files", [])

    @classmethod
    async def _fetch_tree(cls, client: httpx.AsyncClient, repo_path: str, branch: str) -> Optional[List[dict]]:
        url = f"{cls.BASE_URL}/repos/{repo_path}/git/trees/{branch}?recursive=1"
        response = await client.get(url)
        if response.status_code == 200:
            return response.json().get("tree", [])
        return None

    @classmethod
    async def _fetch_file_content(
        cls,
        client: httpx.AsyncClient,
        repo_path: str,
        file_path: str,
        branch: str,
    ) -> Optional[str]:
        url = f"{cls.BASE_URL}/repos/{repo_path}/contents/{file_path}?ref={branch}"
        response = await client.get(url)
        if response.status_code == 200:
            data = response.json()
            if data.get("encoding") == "base64":
                try:
                    return base64.b64decode(data.get("content", "")).decode("utf-8", errors="ignore")
                except Exception:
                    return None
        return None

    @staticmethod
    def _extract_repo_path(url: str) -> Optional[str]:
        parsed = urlparse(url.strip())
        parts = [p for p in parsed.path.strip("/").split("/") if p]
        if len(parts) < 2:
            return None
        owner = parts[0]
        repo = parts[1].removesuffix(".git")
        return f"{owner}/{repo}"

    @classmethod
    def _is_code_file(cls, path: str) -> bool:
        lower = path.lower()
        if any(ignored in lower for ignored in cls.IGNORED_PARTS):
            return False
        if lower.endswith(".min.js") or lower.endswith(".d.ts"):
            return False
        ext = "." + lower.rsplit(".", 1)[-1] if "." in lower else ""
        return ext in cls.ALLOWED_EXTENSIONS

    @staticmethod
    def _path_priority(path: str) -> tuple:
        lower = path.lower().replace("\\", "/")
        high_signal = ("auth", "security", "api", "route", "service", "model", "db", "main", "app", "index", "server")
        parts = lower.split("/")
        filename = parts[-1]
        is_test = (
            any(p in ("test", "tests", "__tests__", "spec", "specs") for p in parts[:-1])
            or filename.startswith("test_")
            or ".test." in filename
            or ".spec." in filename
            or filename.endswith("_test.py")
        )
        is_example = any(p in ("example", "examples", "docs", "demo", "demos") for p in parts[:-1])
        hits = sum(1 for kw in high_signal if kw in lower)
        return (2 if is_test else (1 if is_example else 0), -hits, lower.count("/"), len(lower))

    @classmethod
    def _detect_language(cls, path: str) -> str:
        ext = "." + path.lower().rsplit(".", 1)[-1] if "." in path else ""
        return cls.ALLOWED_EXTENSIONS.get(ext, "unknown")
