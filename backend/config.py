from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    APP_NAME: str = "CodeForge"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True

    DATABASE_URL: str = "sqlite:///./codeforge.db"

    SECRET_KEY: str = "CodeForge2024"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"

    # AI Providers — ALL FREE TIERS
    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "openai/gpt-oss-120b"
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"
    OPENROUTER_API_KEY: str = ""
    OPENROUTER_MODEL: str = "nvidia/nemotron-3.5-lightning:free"
    AI_TIMEOUT_SECONDS: int = 25
    GITHUB_TOKEN: str = ""

    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 465
    SMTP_EMAIL: str = ""
    SMTP_PASSWORD: str = ""

    RATE_LIMIT_PER_MINUTE: int = 60
    MAX_CODE_CHARS: int = 8000
    TAIL_CHARS: int = 2000
    MAX_REVIEWS_PER_DAY: int = 50

    RAG_ENABLED: bool = False
    RAG_MAX_FILES: int = 50
    RAG_MAX_FILE_SIZE: int = 200000
    RAG_TOP_K: int = 3
    CHROMA_PERSIST_DIR: str = "./chroma_data"

    class Config:
        env_file = ".env"


@lru_cache()
def get_settings() -> Settings:
    return Settings()