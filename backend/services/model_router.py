import json
import re
import time
import httpx
import google.generativeai as genai
from config import get_settings

settings = get_settings()


def _extract_balanced_object(text: str) -> str:
    """Extract the first balanced {...} JSON object from text."""
    start = text.find("{")
    if start == -1:
        return text
    depth = 0
    in_string = False
    escape = False
    for idx in range(start, len(text)):
        ch = text[idx]
        if escape:
            escape = False
            continue
        if ch == "\\":
            escape = True
            continue
        if ch == '"':
            in_string = not in_string
            continue
        if in_string:
            continue
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                return text[start : idx + 1]
    return text[start:]


def extract_json_object(text: str) -> dict:
    """Safely parse a JSON object from LLM output, including markdown fences & minor syntax issues."""
    if not text:
        raise ValueError("Empty model response")

    cleaned = text.strip()
    fence_match = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", cleaned, re.DOTALL | re.IGNORECASE)
    candidate = fence_match.group(1) if fence_match else _extract_balanced_object(cleaned)

    # Attempt 1: strict=False tolerates raw control chars/newlines inside JSON strings
    try:
        return json.loads(candidate, strict=False)
    except json.JSONDecodeError:
        pass

    # Attempt 2: strip trailing commas before } or ]
    sanitized = re.sub(r",\s*([}\]])", r"\1", candidate)
    try:
        return json.loads(sanitized, strict=False)
    except json.JSONDecodeError:
        pass

    # Attempt 3: try greedy regex fallback (handles unbalanced inner string quotes)
    obj_match = re.search(r"\{.*\}", cleaned, re.DOTALL)
    if obj_match:
        greedy = re.sub(r",\s*([}\]])", r"\1", obj_match.group(0))
        return json.loads(greedy, strict=False)

    return json.loads(sanitized, strict=False)


class ModelRouter:
    """Multi-provider LLM router with automatic fallback & telemetry: Gemini -> Groq -> OpenRouter."""

    def __init__(self):
        self.provider_used = None
        if settings.GEMINI_API_KEY:
            genai.configure(api_key=settings.GEMINI_API_KEY)

    def _providers(self) -> list:
        providers = []
        if settings.GEMINI_API_KEY:
            providers.append("gemini")
        if settings.GROQ_API_KEY:
            providers.append("groq")
        if settings.OPENROUTER_API_KEY:
            providers.append("openrouter")
        return providers

    @staticmethod
    def _estimate_tokens(text: str) -> int:
        return max(1, len(text or "") // 4) if text else 0

    def _call_gemini(self, prompt: str, json_mode: bool = True) -> tuple[str, str, dict]:
        model_name = settings.GEMINI_MODEL or "gemini-3.5-flash-lite"
        base_config = {"temperature": 0.1}
        model = genai.GenerativeModel(model_name, generation_config=base_config)

        response = None
        if json_mode:
            try:
                response = model.generate_content(
                    prompt,
                    generation_config={**base_config, "response_mime_type": "application/json"},
                    request_options={"timeout": settings.AI_TIMEOUT_SECONDS},
                )
            except Exception as e:
                if "Unknown field" not in str(e) and "request_options" not in str(e) and "response_mime_type" not in str(e):
                    raise

        if response is None:
            try:
                response = model.generate_content(
                    prompt,
                    generation_config=base_config,
                    request_options={"timeout": settings.AI_TIMEOUT_SECONDS},
                )
            except Exception as e:
                if "Unknown field" not in str(e) and "request_options" not in str(e):
                    raise
                response = model.generate_content(prompt, generation_config=base_config)

        try:
            text = response.text or ""
        except Exception:
            # Handle multi-part Gemini responses safely
            parts = []
            for cand in getattr(response, "candidates", []) or []:
                content = getattr(cand, "content", None)
                for part in getattr(content, "parts", []) or []:
                    part_text = getattr(part, "text", None)
                    if part_text:
                        parts.append(part_text)
            text = "\n".join(parts)

        usage = {}
        meta = getattr(response, "usage_metadata", None)
        if meta:
            usage = {
                "prompt_tokens": int(getattr(meta, "prompt_token_count", 0) or 0),
                "completion_tokens": int(getattr(meta, "candidates_token_count", 0) or 0),
            }
        return text, f"gemini:{model_name}", usage

    def _call_groq(self, prompt: str, json_mode: bool = True) -> tuple[str, str, dict]:
        from groq import Groq

        model_name = settings.GROQ_MODEL or "openai/gpt-oss-120b"
        client = Groq(api_key=settings.GROQ_API_KEY, timeout=settings.AI_TIMEOUT_SECONDS)
        kwargs = {
            "model": model_name,
            "messages": [{"role": "user", "content": prompt}],
            "temperature": 0.1,
        }
        if json_mode:
            kwargs["response_format"] = {"type": "json_object"}

        try:
            completion = client.chat.completions.create(**kwargs)
        except Exception as e:
            if json_mode and "response_format" in str(e).lower():
                kwargs.pop("response_format", None)
                completion = client.chat.completions.create(**kwargs)
            else:
                raise

        text = completion.choices[0].message.content or ""
        usage = {}
        u = getattr(completion, "usage", None)
        if u:
            usage = {
                "prompt_tokens": int(getattr(u, "prompt_tokens", 0) or 0),
                "completion_tokens": int(getattr(u, "completion_tokens", 0) or 0),
            }
        return text, f"groq:{model_name}", usage

    def _call_openrouter(self, prompt: str, json_mode: bool = True) -> tuple[str, str, dict]:
        candidates = [
            settings.OPENROUTER_MODEL or "nvidia/nemotron-3.5-lightning:free",
            "z-ai/glm-5.3:free",
            "nvidia/nemotron-3-ultra-550b-a55b:free",
        ]
        models_to_try = list(dict.fromkeys(candidates))
        last_error = "No OpenRouter models tried"

        with httpx.Client(timeout=settings.AI_TIMEOUT_SECONDS) as client:
            for model_name in models_to_try:
                payload = {
                    "model": model_name,
                    "messages": [{"role": "user", "content": prompt}],
                    "temperature": 0.1,
                }
                if json_mode:
                    payload["response_format"] = {"type": "json_object"}

                resp = client.post(
                    "https://openrouter.ai/api/v1/chat/completions",
                    headers={
                        "Authorization": f"Bearer {settings.OPENROUTER_API_KEY}",
                        "Content-Type": "application/json",
                    },
                    json=payload,
                )
                if resp.status_code == 400 and json_mode and "response_format" in resp.text.lower():
                    payload.pop("response_format", None)
                    resp = client.post(
                        "https://openrouter.ai/api/v1/chat/completions",
                        headers={
                            "Authorization": f"Bearer {settings.OPENROUTER_API_KEY}",
                            "Content-Type": "application/json",
                        },
                        json=payload,
                    )
                if resp.status_code < 400:
                    data = resp.json()
                    text = data["choices"][0]["message"]["content"] or ""
                    u = data.get("usage") or {}
                    usage = {
                        "prompt_tokens": int(u.get("prompt_tokens", 0) or 0),
                        "completion_tokens": int(u.get("completion_tokens", 0) or 0),
                    }
                    return text, f"openrouter:{model_name}", usage

                last_error = f"{model_name} HTTP {resp.status_code}: {resp.text[:200]}"
                if resp.status_code not in (404, 429, 502, 503):
                    break

        raise RuntimeError(last_error)

    def _generate_with_meta(self, prompt: str, json_mode: bool = True) -> tuple[str, dict]:
        providers = self._providers()
        if not providers:
            raise RuntimeError("No AI provider API keys configured")

        errors = []
        overall_start = time.time()
        for idx, name in enumerate(providers):
            try:
                if name == "gemini":
                    res = self._call_gemini(prompt, json_mode=json_mode)
                elif name == "groq":
                    res = self._call_groq(prompt, json_mode=json_mode)
                else:
                    res = self._call_openrouter(prompt, json_mode=json_mode)

                text, label = res[0], res[1]
                usage = res[2] if len(res) > 2 and isinstance(res[2], dict) else {}

                if text and text.strip():
                    self.provider_used = label
                    prompt_tokens = usage.get("prompt_tokens") or self._estimate_tokens(prompt)
                    completion_tokens = usage.get("completion_tokens") or self._estimate_tokens(text)
                    meta = {
                        "provider": label,
                        "latency_ms": int((time.time() - overall_start) * 1000),
                        "prompt_tokens": prompt_tokens,
                        "completion_tokens": completion_tokens,
                        "total_tokens": prompt_tokens + completion_tokens,
                        "fallback_triggered": idx > 0,
                        "attempts": idx + 1,
                    }
                    return text, meta
            except Exception as e:
                errors.append(f"{name}: {e}")

        raise RuntimeError(f"All AI providers failed ({'; '.join(errors)})")

    def analyze_code(self, prompt: str, agent_type: str = "default") -> str:
        text, _ = self._generate_with_meta(prompt, json_mode=True)
        return text

    def analyze_code_with_provider(self, prompt: str, agent_type: str = "default") -> tuple[str, str]:
        text, meta = self._generate_with_meta(prompt, json_mode=True)
        return text, meta["provider"]

    def analyze_code_with_meta(self, prompt: str, agent_type: str = "default") -> tuple[str, dict]:
        return self._generate_with_meta(prompt, json_mode=True)

    def parse_json_with_repair(self, text: str, agent_type: str = "default") -> dict:
        """Parse LLM JSON; on syntax errors (e.g. unescaped quotes), run one cheap self-repair call."""
        try:
            return extract_json_object(text)
        except Exception as err:
            repair_prompt = (
                "Fix the JSON syntax error below and return ONLY valid JSON (escape any inner quotes inside code strings).\n"
                f"ERROR: {err}\n\n"
                f"BROKEN_JSON:\n{text[:6000]}"
            )
            repaired_text, _ = self._generate_with_meta(repair_prompt, json_mode=True)
            return extract_json_object(repaired_text)

    def chat(self, prompt: str) -> str:
        text, _ = self._generate_with_meta(prompt, json_mode=False)
        return text


model_router = ModelRouter()
