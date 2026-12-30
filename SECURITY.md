# Security Policy

Security is a core part of **CodeForge** — both in what it reviews and how it handles untrusted code.

## Reporting a Vulnerability

If you discover a security issue (such as a secret-redaction bypass, prompt-injection vulnerability, SSRF, or authentication/data-exposure issue), **please do not open a public issue**.

Instead:
- Use **GitHub Private Vulnerability Reporting** (`Security` tab → `Report a vulnerability`), **or**
- Reach out privately on [LinkedIn](https://linkedin.com/in/varsha-dwivedi-ab6207380)

Please include steps to reproduce, affected file/endpoint, and a short summary of the impact. Reports are reviewed on a **best-effort basis** (typically within a few days).

## Security Model Overview

- **Untrusted input assumption:** Submitted code and GitHub PR diffs are treated as untrusted input and run with prompt-injection defenses.
- **Secret redaction:** Known secret/token patterns are redacted before prompts are sent to external LLM providers.
- **Hybrid verification:** Deterministic AST static checks run alongside multi-agent LLM reviewers and a Critic verifier to reduce false positives and risky output.
- **Self-hosting recommended for sensitive code:** For private or regulated repositories, run CodeForge locally via Docker Compose rather than the public demo.

## Supported Versions

| Version | Supported |
| :--- | :--- |
| `main` (latest) | ✅ |
| Older commits | ❌ |

## Usage Note

Please **do not paste real production secrets, API keys, or confidential company code** into the public hosted demo. When self-hosting, keep API keys in local `.env` files and never commit them.
