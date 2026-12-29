# CodeForge — Multi-Agent Code Review Platform

An end-to-end, evidence-first code review platform built with **FastAPI**, **Next.js 14**, **SQLAlchemy**, and a **multi-stage multi-agent verification pipeline**.

CodeForge reviews pasted snippets, uploaded multi-file projects, public **GitHub repositories**, and **Pull Request diffs** — masking credentials before analysis, running four specialist agents alongside deterministic static checks (`ASTChecker` + regex rules), deduplicating findings, and auditing every candidate issue with a second-pass **Critic / Verifier Agent** before saving the report.

> **Live Demo:** _Add your deployed URL here after hosting on Vercel / Amplify Gen 3 + Render_  
> **Architecture Deep Dive:** [ARCHITECTURE.md](./ARCHITECTURE.md)

---

## Why I Built This

Most single-prompt LLM code-review demos have three real-world problems:
1. They **leak hardcoded secrets** pasted inside snippets to external model APIs.
2. They emit **noisy false positives** (for example, flagging an allowlisted URL fetch as SSRF or `subprocess.run(..., shell=False)` as command injection).
3. They **hallucinate fixes and evidence lines** that don't exist in the actual code.

CodeForge was engineered to solve all three using **pre-analysis redaction, deterministic checks, strict output schemas, evidence grounding, adversarial Critic verification, and measurable evaluation**.

---

## System Architecture

```mermaid
flowchart LR
    UI["Next.js 14 Workspace\n(Pearl Light / Obsidian Dark,\nSSE Progress, Compare, Assistant)"]
    API["FastAPI Backend\n(Instant JWT Auth, Rate Limits)"]
    GH["GitHubService\n(Repo Files + PR Diff via unidiff)"]
    CTX["RepoContextBuilder\n(Import & Symbol Ranking)"]
    SEC["SecretDetector\n(Mask Pre-LLM + Safe CWE-798)"]
    PG["PromptGuard\n(Injection Signal Telemetry)"]
    ORCH["Orchestrator\n(Parallel ThreadPool)"]
    AGENTS["4 Specialist Agents\n(Security, Performance, Quality, Logic)"]
    STATIC["ASTChecker (Python) +\nLocal Regex Rules"]
    DEDUP["Deduplicator\n((CWE, line) / (title, line))"]
    CRITIC["Critic / Verifier Agent\n(verified / uncertain / dismissed)"]
    ASTFIX["ast.parse Fix Check"]
    ROUTER["ModelRouter\n(Gemini -> Groq -> OpenRouter)"]
    DB[("SQLite (dev)\nPostgreSQL (prod)")]

    UI -->|REST / SSE + JWT| API
    API --> GH
    GH --> CTX
    API --> SEC
    SEC --> PG
    SEC --> ORCH
    CTX --> ORCH
    ORCH --> AGENTS
    ORCH --> STATIC
    AGENTS --> ROUTER
    AGENTS --> DEDUP
    STATIC --> DEDUP
    DEDUP --> CRITIC
    CRITIC --> ROUTER
    CRITIC --> ASTFIX
    ASTFIX --> DB
    API --> DB
```

---

## Key Features

- **Multi-Stage Agent Pipeline:** Four parallel specialist agents (`Security`, `Performance`, `Quality`, `Logic`) validated with Pydantic schemas (`agent_schemas.py`), 1-shot JSON repair fallback, deterministic rules + Python `ASTChecker`, CWE/line deduplication, and second-pass **Critic verification**.
- **Pre-Analysis Secret Shield:** Detects OpenAI, Stripe, Groq, HuggingFace, Slack, AWS, Google, GitHub (`ghp_`/`github_pat_`), JWT, private keys, and DB URIs via `re.finditer()` span merging — masking values before external calls, emitting safe `CWE-798` findings, and storing **only redacted code** in the database.
- **GitHub Repository & PR Diff Scanning:**
  - **Repository URLs:** Auto-detects default branch, skips `node_modules`/`.venv`/`dist`/`tests/`/`examples/`/`docs/`, ranks supporting files by import & symbol overlap (`RepoContextBuilder`, zero heavy ML deps).
  - **Pull Request URLs (`/pull/123`):** Parses changed hunks with `unidiff` and forwards the PR title/body as the **Logic Agent's** stated intent.
- **Syntax-Verified Diff Fixes:** Findings display unified before/after diffs with line gutters and copy-fix action. Python suggested fixes are parsed with `ast.parse` and badged `syntax verified` when valid.
- **Resilient Multi-Provider Routing:** Automatic failover across **Gemini → Groq → OpenRouter**, tracking token usage, latency, failovers, and provider distribution in the **`/insights` Telemetry** dashboard (kept off the developer-facing review report).
- **Workspace-Aware Assistant (with Guardrails):** Docked side-by-side panel (renders structured Markdown via safe React nodes, shifts `/reviews/[id]` left so nothing is covered) with zero-cost jailbreak/off-topic pre-filters, secret redaction, XML delimiters, and output scrubbing. Logged-out visitors get a local static FAQ with zero API spend.
- **Complete Full-Stack Product:** Instant JWT signup/login (IP + email rate limiting, bcrypt, `Change Password`), Projects CRUD, Team collaboration with membership isolation, **Compare Reviews** (score delta + Resolved / New / Still Present findings diff), `Ctrl+K` command palette, real-time SSE streaming (5s preview countdown for built-in samples), JSON export, and A4 print-ready HTML-escaped PDF reports.

---

## Verified Evaluation Results

The benchmark harness (`backend/evals/dataset.json` + `backend/evals/run_eval.py`) covers true-positive bugs across **Python, JavaScript, Go, and Java**, clean false-positive traps (`shell=False`, `ast.literal_eval`, `yaml.safe_load`, allowlisted SSRF, escaped HTML, guarded division, SHA-256, parameterized Go), and **3 prompt-injection jailbreaks** (including a fake `</CODE_TO_REVIEW>` XML-escape attack).

| Saved Report | Dataset Size | Mode | Precision | Recall | F1 Score | Clean Controls | Prompt-Injection Defense |
| :--- | :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| `eval_full.json` | 30 cases | `full` *(4 agents + rules + Critic)* | **100.0%** | **85.7%** | **92.3%** | **100.0%** | **100.0%** |
| `eval_rules.json` | 40 cases | `rules` *(regex baseline only)* | 92.9% | 44.8% | 60.4% | 90.9% | 100.0% |

> **Note:** In the 30-case `full` burst run (`128,952` total tokens across `115` Gemini, `1` Groq, and `2` OpenRouter calls), `25` findings were verified and `1` regex SSRF false positive (`trap-allowlisted-ssrf`) was dismissed by the Critic; `3` misses came from free-tier rate-limit timeouts during back-to-back runs. The dataset was subsequently expanded to **40 cases** (adding Go SQLi, Java command injection, Python IDOR, Flask SSTI, JWT `verify_signature: False`, open redirect, weak MD5, mutable defaults, and clean controls), and `ASTChecker` was added to catch Python AST issues deterministically before calling any LLM.

---

## What I Learned & Bugs I Caught

Building and testing this end to end surfaced real engineering lessons that simple tutorial apps rarely hit:

1. **Privacy vs. Recall conflict in Secret Redaction:** Masking secrets before calling LLMs protected credentials, *but* silently caused hardcoded-secret eval cases to return false negatives (`FN`). Emitting safe redacted `CWE-798` issues directly from the pre-redaction scan (`SecretDetector.to_issues()`) restored recall without ever sending raw secrets to external APIs.
2. **Stage ordering matters more than prompt wording:** Originally, deterministic regex rules ran *after* the Critic Verifier — allowing a regex false positive (`trap-allowlisted-ssrf`) to slip straight into the final report. Moving static rules **before** deduplication and `VerifierAgent` lifted Precision to **100.0%** and Clean Controls to **100.0%**.
3. **Never trust raw code storage:** Early versions masked secrets before calling LLMs, yet still wrote raw `req.code` into `reviews.code_content`. Auditing the persistence layer caught and fixed this so only **redacted** code is stored in the database.
4. **LLM outputs are messy in production:** Free-tier models occasionally return commentary, trailing commas, or multi-part responses. Hardening JSON extraction + adding strict Pydantic schemas + a 1-shot JSON repair call eliminated silent parse failures.
5. **Security-first design beats convenience features:** Removing OTP removed signup friction for portfolio demos, *without* adding an insecure unverified "reset password by email" endpoint — instead pairing IP/email rate limiting with an authenticated **Change Password** flow. Similarly, removing a one-click `Re-run Analysis` button and restricting `/retry` to `failed` reviews protects API quotas from accidental burn.
6. **Lightweight heuristics beat unnecessary ML complexity:** For multi-file repo context on free tiers, an import/symbol-overlap ranker (`RepoContextBuilder`) and `unidiff` PR hunk parsing delivered fast, reliable context without heavy ChromaDB/PyTorch container overhead.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Python 3.12, FastAPI, SQLAlchemy 2.0, Pydantic v2, `unidiff`, `bcrypt`, `python-jose` |
| **AI & Analysis** | Multi-agent thread pool, Critic Verifier, Python `ast`, regex static rules, Gemini → Groq → OpenRouter failover |
| **Database** | SQLite (local dev), PostgreSQL 16 (Docker Compose / Neon / Render) |
| **Frontend** | Next.js 14 (App Router), React, TypeScript, Tailwind CSS (`cf-*` semantic tokens), Framer Motion, Recharts |
| **Tooling & CI** | Docker & Docker Compose, GitHub Actions CI, Render Blueprint (`render.yaml`), `unittest` (20 offline tests) |

---

## Quick Start

### Local Development (Python 3.12 + Node 20)

```powershell
# 1. Backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
copy backend\.env.example backend\.env   # add your keys
cd backend
python check_providers.py                # verify AI & GitHub keys
python -m unittest test_suite.py -v      # 20 offline unit & API tests
uvicorn main:app --reload

# 2. Frontend (second terminal)
cd frontend
copy .env.example .env.local
npm install
npm run dev
```

* Frontend: `http://localhost:3000`
* API Docs: `http://localhost:8000/docs`

### Docker Compose (Full Stack + PostgreSQL)

```bash
docker compose up --build
```

### Run Evaluations

```powershell
cd backend
python -m evals.run_eval --mode rules    # offline deterministic baseline
python -m evals.run_eval --mode full     # full multi-agent + Critic pipeline
```

---

## Free Cloud Deployment

1. **Database:** Create a free PostgreSQL instance on **Neon** and copy the `postgresql://...` URI.
2. **Backend:** Deploy via [render.yaml](./render.yaml) on **Render** (`DEBUG=False`, auto-generated `SECRET_KEY`, set `DATABASE_URL`, `CORS_ORIGINS`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`, and optional `GITHUB_TOKEN`).
3. **Frontend:** Deploy `frontend/` on **Vercel** or **AWS Amplify Gen 3** with `NEXT_PUBLIC_API_URL` pointing to your live Render URL.
4. Update `CORS_ORIGINS` on Render to match your exact live frontend origin.

---

## Honest Limitations

- Automated code review finds high-signal patterns faster — it **cannot prove** code is completely secure or replace human audits.
- Rate limiting currently uses an in-memory sliding window (with automatic stale-key pruning); multi-instance scaling should move it to Redis.
- Reviews execute in a thread pool behind SSE; very large repos would benefit from an async worker queue.
- Free-tier LLM bursts can hit daily caps and trigger failover latency spikes.

For full architectural details, diagrams, and database schema, see [ARCHITECTURE.md](./ARCHITECTURE.md).
