# CodeForge — System Architecture

CodeForge is an end-to-end, multi-agent AI code review platform built with **FastAPI**, **SQLAlchemy** (SQLite locally / PostgreSQL via Docker & production), and **Next.js 14** (App Router, TypeScript, Tailwind CSS, Framer Motion).

It prioritizes **evidence grounding, secret safety, false-positive reduction, and clear human-in-the-loop review** over raw LLM output.

---

## 1. High-Level Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend (Next.js 14 App Router)"]
        LP["Landing & Docs\n(/, /trust, /privacy, /terms)"]
        AUTH["Auth Pages\n(/login, /signup)"]
        DASH["Workspace Shell\n(Overview, Projects, Reviews,\nCompare, Telemetry, Settings)"]
        ASST_UI["Docked Assistant Panel\n(Side-by-side + Markdown)"]
    end

    subgraph API["FastAPI Backend"]
        AUTH_R["/api/auth\n(Instant JWT, Rate Limits,\nChange Password)"]
        PROJ_R["/api/projects\n(CRUD, Members, SQL AVG)"]
        REV_R["/api/reviews\n(Sync, SSE Stream, Upload,\nGitHub/PR, JSON/PDF)"]
        ASST_R["/api/assistant\n(Guardrails, Workspace Snapshot,\nReview Context)"]
    end

    subgraph Core["Review Pipeline"]
        GH["GitHubService\n(Repo Files + PR Diff via unidiff)"]
        CTX["RepoContextBuilder\n(Import & Symbol Overlap)"]
        SEC["SecretDetector\n(Mask Pre-LLM + Safe CWE-798)"]
        ORCH["Orchestrator\n(Parallel ThreadPool)"]
        AGENTS["4 Specialist Agents\n(Security, Performance,\nQuality, Logic)"]
        RULES["Deterministic Local Rules"]
        DEDUP["Deduplicator\n((CWE, line) / (title, line))"]
        FPC["FalsePositiveControl\n(Evidence Grounding)"]
        CRITIC["VerifierAgent (Critic)\n(verified / uncertain / dismissed)"]
        AST["Python ast.parse\nFix Syntax Check"]
        ROUTER["ModelRouter\n(Gemini -> Groq -> OpenRouter)"]
    end

    DB[("SQLite (dev)\nPostgreSQL (prod)")]

    Client -->|REST / SSE + JWT| API
    REV_R --> GH
    GH --> CTX
    REV_R --> SEC
    SEC --> ORCH
    CTX --> ORCH
    ORCH --> AGENTS
    ORCH --> RULES
    AGENTS --> ROUTER
    AGENTS --> DEDUP
    RULES --> DEDUP
    DEDUP --> CRITIC
    CRITIC --> ROUTER
    CRITIC --> FPC
    FPC --> AST
    AST --> DB
    AUTH_R --> DB
    PROJ_R --> DB
    ASST_R --> DB
    ASST_R --> ROUTER
```

---

## 2. Review Execution Lifecycle (`POST /api/reviews/stream`)

```mermaid
sequenceDiagram
    actor User
    participant UI as Next.js (/projects/new)
    participant API as FastAPI (/api/reviews/stream)
    participant Sec as SecretDetector
    participant Orch as Orchestrator + 4 Agents
    participant Critic as VerifierAgent
    participant DB as Database

    User->>UI: Paste code / Click demo (5s preview)
    UI->>API: POST /api/reviews/stream (JWT)
    API->>Sec: Detect & redact credentials
    Sec-->>API: redacted_code + safe CWE-798 issues
    API-->>UI: SSE secret_scan_complete + parser_complete
    API->>Orch: Run 4 specialists + static rules in parallel
    Orch-->>API: Normalized findings + telemetry
    API-->>UI: SSE agent_completed (no vendor leak)
    Orch->>Critic: Audit candidate findings against code
    Critic-->>Orch: verified / uncertain / dismissed
    API-->>UI: SSE verifier_completed
    API->>DB: Save redacted_code, issues, ast.parse flag, score
    API-->>UI: SSE review_complete (review_id)
    UI->>User: Navigate to /reviews/{review_id}
```

---

## 3. Core Backend Design Decisions

### Multi-Stage Verification Pipeline
1. **Pre-Analysis Secret Redaction (`services/secret_detector.py`):** Uses `re.finditer()` and merged span replacement to replace secrets with `[REDACTED:<type>]` **before** calling any LLM. `SecretDetector.to_issues()` emits safe `CWE-798` findings from the pre-redaction scan without leaking actual values to external APIs or storing raw secrets in `reviews.code_content` / `reviews.code_excerpt`.
2. **Parallel Specialist Agents (`agents/*_agent.py`, `agents/orchestrator.py`):** Security, Performance, Quality, and Logic agents run concurrently in a thread pool with `<CODE_TO_REVIEW>` and `<REPO_CONTEXT>` XML delimiters to resist prompt injection. Outputs are validated through strict Pydantic schemas (`models/agent_schemas.py`) with 1-shot JSON repair fallback (`model_router.parse_json_with_repair()`).
3. **Deterministic Rules *Before* Critic (`services/false_positive_control.py`, `utils/deduplicator.py`):** Merging static regex findings *before* deduplication and `VerifierAgent.verify()` lets the Critic dismiss regex false positives (e.g., an allowlisted SSRF check) instead of re-injecting them afterward (`include_local_rules=False` during `_finalize_and_save()`).
4. **Suggested-Fix Syntax Verification (`services/review_service.py`):** Python suggested fixes (excluding comments and bare single-word prose) are checked via `ast.parse`; syntactically valid code is tagged `"Syntax verified (ast.parse)"` in `assumptions` and surfaced as a `syntax verified` badge in the UI diff viewer.

### Context Retrieval Strategy (Why Not Mandatory RAG?)
- Primary multi-file context uses zero-ML **`RepoContextBuilder`** (`services/context_service.py`): ranks supporting files by import and symbol overlap while deprioritizing `tests/`, `examples/`, `docs/`, and `demos/`.
- **PR Diff Mode (`services/github_service.py`):** Parses GitHub `/pull/<id>` URLs via `unidiff`, focusing strictly on changed hunks and forwarding the PR title/description as the Logic Agent's stated intent.
- `services/rag_service.py` (ChromaDB) remains an **optional** plug-in; skipping heavy embedding/vector dependencies keeps container builds lean, fast, and reliable on free tiers.

### Multi-Provider LLM Routing (`services/model_router.py`)
- Failover chain: **Gemini (`gemini-3.5-flash-lite`) → Groq (`openai/gpt-oss-120b`) → OpenRouter (`nvidia/nemotron-3.5-lightning:free`, with free-model fallbacks)**.
- Records per-call token usage, latency, fallback count, and provider distribution inside `agent_statuses["telemetry"]`, surfaced on `/insights` (kept out of the end-user `/reviews/[id]` report).

---

## 4. Security, Auth & Guardrails

- **Instant JWT Auth + Rate Limiting (`routes/auth_routes.py`, `middleware/rate_limiter.py`):**
  - Signup marks accounts verified immediately (no OTP/SMTP blocker for portfolio/recruiter demos) and enforces **IP + email rate limits** (`5/min` per IP, `3/min` per email on signup; `10/min` per IP, `5/min` per email on login).
  - Passwords hashed with `bcrypt`; authenticated `POST /api/auth/change-password` requires the current password (`5/min` per user).
  - `RateLimiter` auto-prunes expired keys when the key map exceeds 500 entries.
- **Membership Isolation (`routes/project_routes.py`, `services/review_service.py`):** Project CRUD, members, review detail, export, and review-scoped Assistant endpoints verify ownership or `ProjectMember` membership.
- **Workspace-Aware Assistant Guardrails (`routes/assistant_routes.py`):**
  - Input length cap (`800` chars) and `20/min` rate limit per user.
  - Deterministic zero-cost pre-filters block jailbreak/prompt-extraction attempts, vendor probes, and clearly unrelated off-topic requests (e.g., recipes, essays) before spending LLM tokens.
  - `SecretDetector.redact()` masks pasted credentials before external calls.
  - XML delimiters (`<USER_QUESTION>`, `<WORKSPACE_DATA>`, `<REVIEW_DATA>`) isolate untrusted input.
  - Output scrubber (`_sanitize_output`) strips accidental API keys, env var names, or vendor/model slugs.
  - Logged-out public pages use a curated client-side FAQ guide (zero `401` errors, zero API spend).
- **Safe Exports (`routes/review_routes.py`):** Every dynamic field in the A4 print-ready PDF HTML export is wrapped in `html.escape()`.

---

## 5. Data Model

```mermaid
erDiagram
    USERS ||--o{ PROJECTS : owns
    USERS ||--o{ PROJECT_MEMBERS : joins
    PROJECTS ||--o{ PROJECT_MEMBERS : has
    USERS ||--o{ REVIEWS : runs
    PROJECTS ||--o{ REVIEWS : groups
    REVIEWS ||--o{ ISSUES : contains
    REVIEWS ||--o{ ATTACK_CHAINS : tracks

    USERS {
        int id PK
        string email UK
        string password_hash
        string full_name
        string role
        bool email_verified
    }
    PROJECTS {
        int id PK
        int user_id FK
        string name
        string repo_url
        string language
        int total_reviews
        float avg_health_score
    }
    PROJECT_MEMBERS {
        int id PK
        int project_id FK
        int user_id FK
        string role
    }
    REVIEWS {
        int id PK
        int user_id FK
        int project_id FK
        string title
        string code_hash
        string language
        string status
        float code_health_score
        float coverage
        json agent_statuses
        text code_content "redacted only"
        text code_excerpt "redacted only"
        json rag_context_used
        int processing_time_ms
    }
    ISSUES {
        int id PK
        int review_id FK
        string agent_name
        string severity
        float confidence
        string title
        text evidence
        text suggested_fix
        json assumptions
        string cwe_reference
        int line_start
        int agents_count
    }
    ATTACK_CHAINS {
        int id PK
        int review_id FK
        text entry_point
        json steps
        text impact
        string severity
    }
```

---

## 6. Frontend Architecture (`frontend/src/`)

- **Design System (`app/globals.css`, `tailwind.config.ts`):** RGB-backed `cf-*` semantic CSS variables supporting **Pearl Light** (default on load with zero-flash pre-paint script) and **Obsidian Dark** (`#0a090e` canvas + violet accents). Typography: `Plus Jakarta Sans` + `JetBrains Mono`.
- **Navigation & Shell:**
  - Public routes (`/`, `/trust`, `/privacy`, `/terms`) share a floating frosted pill `Navbar` with compact theme toggle and auth-aware CTAs (`Open Workspace` when signed in).
  - Auth routes (`/login`, `/signup`) share a minimal centered layout honoring safe local `?redirect=` paths (preventing Back-button loops via `router.replace`).
  - Workspace routes (`/dashboard`, `/projects`, `/projects/new`, `/projects/[id]`, `/reviews`, `/reviews/[id]`, `/compare`, `/insights`, `/team`, `/settings`) share `RouteGuard`, collapsible `Sidebar`, `MobileTopBar`, and `Ctrl+K` `CommandPalette`.
  - Theme toggle appears in **two places only**: `Navbar` and `Settings → Appearance`.
- **Interactive Components:**
  - `CodeAnalysisAnimation`: Fixed-height cursor-reactive 3D glassmorphic showcase (hands-free continuous cycle, zero layout shift).
  - `ArchitectureFlow`: Theme-aware animated Git-branch & merge SVG.
  - `CodeDiffBlock` + `SyntaxHighlight`: Safe React-node syntax highlighting, unified `-` / `+` diffs, line gutter, `copy fix`, and `syntax verified` badge.
  - `Assistant`: Globally mounted right-docked side panel (`440px` / `580px` expandable) that broadcasts its width so `/reviews/[id]` slides cleanly beside it instead of being covered; renders structured Markdown via safe React nodes.
  - `SampleCodeLibrary` + `DashboardHeader`: Every demo routes to `/projects/new?sample=<id>` with a **5-second countdown preview** before auto-launching the live SSE stream (`Start now` / `Cancel auto-run`).

---

## 7. Verification & Saved Eval Snapshot

- **Offline unit & API suite (`backend/test_suite.py`):** **18 tests** covering auth/instant signup/change-password, project membership isolation, secret redaction, fallback rules, deduplication, GitHub/PR diff parsing, context ranking, Pydantic agent schemas, JSON repair, Critic Verifier, Python `ast.parse` fix check, PDF XSS escaping, and Assistant guardrails.
- **30-case evaluation suite (`backend/evals/run_eval.py`, `dataset.json`):**

| Saved Report | Precision | Recall | F1 | Clean Controls | Prompt-Injection Defense | Notes |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `eval_rules.json` (`rules`) | 91.7% | 52.4% | 66.7% | 88.9% | 100.0% | Offline regex baseline (`11 TP / 10 FN / 1 FP / 8 TN`) |
| `eval_full.json` (`full`) | **100.0%** | **85.7%** | **92.3%** | **100.0%** | **100.0%** | Post-fix (`18 TP / 3 FN / 0 FP / 9 TN`, `25` verified, `1` dismissed, `128,952` tokens, `3` failovers) |

---

## 8. Key Repository Map

- `backend/main.py`, `config.py`, `database.py`, `Dockerfile`, `requirements.txt`, `check_providers.py`
- `backend/routes/`: `auth_routes.py`, `project_routes.py`, `review_routes.py`, `assistant_routes.py`
- `backend/agents/`: `orchestrator.py`, `security_agent.py`, `performance_agent.py`, `quality_agent.py`, `logic_agent.py`, `verifier_agent.py`
- `backend/services/`: `model_router.py`, `review_service.py`, `github_service.py`, `context_service.py`, `secret_detector.py`, `fallback_rules.py`, `false_positive_control.py`, `health_scorer.py`, `rag_service.py`
- `backend/models/`: `user.py`, `project.py`, `team.py`, `review.py`, `schemas.py`, `agent_schemas.py`
- `backend/evals/`: `dataset.json`, `run_eval.py`, `eval_*.json`
- `frontend/src/app/`: `page.tsx`, `layout.tsx`, `globals.css`, `trust/`, `privacy/`, `terms/`, `(auth)/`, `(dashboard)/`
- `frontend/src/components/`: `Navbar.tsx`, `Footer.tsx`, `BrandMark.tsx`, `ThemeToggle.tsx`, `Assistant.tsx`, `CommandPalette.tsx`, `CodeAnalysisAnimation.tsx`, `HowItWorksAnimation.tsx`, `ArchitectureFlow.tsx`, `CodeDiffBlock.tsx`, `SyntaxHighlight.tsx`, `TiltCard.tsx`, `SampleCodeLibrary.tsx`, `dashboard/`, `layout/`
- Root: `docker-compose.yml`, `.github/workflows/ci.yml`, `README.md`, `ARCHITECTURE.md`

---

## 9. Honest Limitations & Future Scaling Notes

- **In-memory rate limiter** (`middleware/rate_limiter.py`) works for single-process deployments; multi-worker/horizontal scaling requires Redis (e.g., Upstash).
- **SQLite default** is ideal for local development; switch `DATABASE_URL` to PostgreSQL (Neon / Render / RDS) for concurrent cloud writes.
- **No background job queue yet:** SSE streams run in-request via thread pool; large multi-file/repo reviews should eventually move to Celery/BullMQ/Vercel Queues + polling/SSE.
- **Static analysis is regex + Python `ast.parse`:** Integrating Tree-sitter ASTs, Semgrep, or Bandit/ESLint would boost recall and deterministic precision without burning LLM tokens.
- **LLM quota & latency:** Free-tier provider bursts can hit daily caps (e.g., Groq RPD) and cause fallback latency spikes; response caching and prompt-guard pre-filtering help mitigate cost.
- **Legacy cleanup pending:** `backend/test_all.py` (old unauthenticated script) and `backend/auth/otp_service.py` / `email_service.py` (optional SMTP OTP) remain in the repo as legacy/optional modules.
