"""Quick health check + live model discovery for configured AI providers (never prints secret values)."""
import time
import httpx
import google.generativeai as genai
from config import get_settings
from services.model_router import model_router, extract_json_object

TEST_PROMPT = 'Return strictly valid JSON: {"status": "ok", "provider": "working"}'


def check_provider(name: str, key_present: bool, call_fn):
    if not key_present:
        print(f"[SKIP] {name:<12} — API key not set in backend/.env")
        return

    start = time.time()
    try:
        text, label = call_fn(TEST_PROMPT, json_mode=True)
        parsed = extract_json_object(text)
        ms = int((time.time() - start) * 1000)
        print(f"[PASS] {name:<12} — {label} | {ms}ms | response={parsed}")
    except Exception as e:
        ms = int((time.time() - start) * 1000)
        print(f"[FAIL] {name:<12} — {ms}ms | error={e}")


def list_available_models(settings):
    print("\n" + "=" * 65)
    print("Available Models on Your Keys")
    print("=" * 65)

    if settings.GEMINI_API_KEY:
        try:
            genai.configure(api_key=settings.GEMINI_API_KEY)
            models = [
                m.name.replace("models/", "")
                for m in genai.list_models()
                if "generateContent" in getattr(m, "supported_generation_methods", [])
            ]
            print(f"Gemini ({len(models)}): {', '.join(models[:15])}")
        except Exception as e:
            print(f"Gemini list_models error: {e}")

    if settings.GROQ_API_KEY:
        try:
            from groq import Groq
            client = Groq(api_key=settings.GROQ_API_KEY)
            models = sorted(m.id for m in client.models.list().data)
            print(f"Groq ({len(models)}): {', '.join(models[:20])}")
        except Exception as e:
            print(f"Groq list_models error: {e}")

    if settings.OPENROUTER_API_KEY:
        try:
            with httpx.Client(timeout=15) as client:
                r = client.get(
                    "https://openrouter.ai/api/v1/models",
                    headers={"Authorization": f"Bearer {settings.OPENROUTER_API_KEY}"},
                )
                if r.status_code == 200:
                    data = r.json().get("data", [])
                    free_models = [m["id"] for m in data if str(m.get("id", "")).endswith(":free")]
                    print(f"OpenRouter free ({len(free_models)}): {', '.join(free_models[:15])}")
                else:
                    print(f"OpenRouter list_models HTTP {r.status_code}: {r.text[:200]}")
        except Exception as e:
            print(f"OpenRouter list_models error: {e}")


if __name__ == "__main__":
    settings = get_settings()
    print("=" * 65)
    print("CodeForge AI Provider Key Check")
    print("=" * 65)
    check_provider("Gemini", bool(settings.GEMINI_API_KEY), model_router._call_gemini)
    check_provider("Groq", bool(settings.GROQ_API_KEY), model_router._call_groq)
    check_provider("OpenRouter", bool(settings.OPENROUTER_API_KEY), model_router._call_openrouter)
    list_available_models(settings)
    print("=" * 65)
    if settings.GITHUB_TOKEN:
        try:
            with httpx.Client(timeout=10) as client:
                r = client.get(
                    "https://api.github.com/rate_limit",
                    headers={
                        "Authorization": f"Bearer {settings.GITHUB_TOKEN}",
                        "Accept": "application/vnd.github+json",
                        "User-Agent": "CodeForge-Reviewer",
                    },
                )
            if r.status_code == 200:
                core = r.json().get("resources", {}).get("core", {})
                print(f"[PASS] GitHub Token — limit {core.get('remaining')}/{core.get('limit')} requests/hr remaining")
            else:
                print(f"[FAIL] GitHub Token — HTTP {r.status_code} (check token validity)")
        except Exception as e:
            print(f"[FAIL] GitHub Token — error={e}")
    else:
        print("[INFO] GITHUB_TOKEN not set (public repos limited to 60 req/hr)")
