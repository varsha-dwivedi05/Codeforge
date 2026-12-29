import ast
import hashlib
from collections import Counter
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from sqlalchemy import func
from models.review import Review, Issue, AttackChain
from models.project import Project
from models.team import ProjectMember
from agents.orchestrator import orchestrator
from services.health_scorer import HealthScorer
from services.secret_detector import SecretDetector
from services.rag_service import rag_service
from services.false_positive_control import FalsePositiveControl
from config import get_settings

settings = get_settings()


class ReviewService:
    @staticmethod
    def get_code_hash(code: str, language: str = "python", intent: str = "") -> str:
        payload = f"{language}::{intent.strip()}::{code}"
        return hashlib.sha256(payload.encode("utf-8")).hexdigest()

    @staticmethod
    def smart_truncate(code: str) -> tuple:
        if len(code) <= settings.MAX_CODE_CHARS:
            return code, False
        head = code[:settings.MAX_CODE_CHARS]
        tail = code[-settings.TAIL_CHARS:]
        truncated = f"{head}\n\n... [truncated] ...\n\n{tail}"
        return truncated, True

    @staticmethod
    def verify_project_access(db: Session, project_id: int, user_id: int) -> bool:
        return db.query(ProjectMember).filter(
            ProjectMember.project_id == project_id,
            ProjectMember.user_id == user_id,
        ).first() is not None

    @staticmethod
    def _finalize_and_save(
        db: Session,
        review: Review,
        final_code: str,
        result: dict,
        project_id: int = None,
    ) -> Review:
        """Shared post-processing & persistence pipeline for sync, stream, and retry reviews."""
        ai_completed = len(result.get("completed_agents", []))
        if ai_completed == 0:
            result["coverage"] = 0
            result["ai_enabled"] = False
        else:
            result["coverage"] = round(ai_completed / 4 * 100)
            result["ai_enabled"] = True

        result["issues"] = FalsePositiveControl.process(
            final_code,
            result.get("issues", []),
            include_local_rules=False,
        )
        health_score = HealthScorer.calculate(result["issues"])

        counts = {"critical": 0, "high": 0, "medium": 0, "low": 0}
        for issue in result["issues"]:
            sev = (issue.get("severity") or "low").lower()
            counts[sev] = counts.get(sev, 0) + 1

        review.status = "completed" if result["coverage"] == 100 else "partial"
        review.code_health_score = health_score
        review.coverage = result["coverage"]
        review.total_issues_found = len(result["issues"])
        review.critical_issues = counts["critical"]
        review.high_issues = counts["high"]
        review.medium_issues = counts["medium"]
        review.low_issues = counts["low"]
        review.agent_statuses = result.get("agent_statuses", {})
        review.processing_time_ms = result.get("processing_time_ms", 0)
        review.ai_enabled = result["ai_enabled"]
        review.completed_at = datetime.now(timezone.utc)

        for issue_data in result["issues"]:
            line_num = issue_data.get("line_number") or issue_data.get("line_start")
            assumptions = list(issue_data.get("assumptions") or [])
            fix_text = (issue_data.get("suggested_fix") or "").strip()
            if fix_text and (review.language or "").lower() == "python" and not fix_text.startswith("#"):
                try:
                    tree = ast.parse(fix_text)
                    is_real_code = bool(tree.body) and not (
                        len(tree.body) == 1
                        and isinstance(tree.body[0], ast.Expr)
                        and isinstance(tree.body[0].value, ast.Name)
                    )
                    if is_real_code and not any(a.startswith("Syntax verified") for a in assumptions):
                        assumptions.append("Syntax verified (ast.parse)")
                except SyntaxError:
                    pass
            issue = Issue(
                review_id=review.id,
                agent_name=issue_data.get("agent_name", "unknown"),
                severity=(issue_data.get("severity") or "low").lower(),
                confidence=float(issue_data.get("confidence", 0.7)),
                title=issue_data.get("title", "Untitled")[:500],
                description=issue_data.get("description", ""),
                evidence=issue_data.get("evidence", ""),
                why_it_matters=issue_data.get("why_it_matters", ""),
                assumptions=assumptions,
                suggested_fix=issue_data.get("suggested_fix", ""),
                cwe_reference=issue_data.get("cwe_reference") or issue_data.get("cwe"),
                line_start=line_num,
                line_end=line_num,
                needs_human_review=issue_data.get("needs_human_review", True),
                agents_count=issue_data.get("agents_count", 1),
            )
            db.add(issue)

        for ac in result.get("attack_chains", []):
            chain = AttackChain(
                review_id=review.id,
                entry_point=ac.get("entry_point", ""),
                steps=ac.get("steps", []),
                impact=ac.get("impact", ""),
                severity=ac.get("severity", "high"),
            )
            db.add(chain)

        if project_id:
            project = db.query(Project).filter(Project.id == project_id).first()
            if project:
                db.flush()
                stats = (
                    db.query(func.count(Review.id), func.avg(Review.code_health_score))
                    .filter(Review.project_id == project_id)
                    .first()
                )
                project.total_reviews = stats[0] if stats else 0
                project.avg_health_score = round(float(stats[1])) if stats and stats[1] is not None else 0

        db.commit()
        db.refresh(review)
        return review

    @classmethod
    def create_review(
        cls,
        db: Session,
        user_id: int,
        code: str,
        language: str = "python",
        project_id: int = None,
        title: str = None,
        intent: str = "",
        extra_context: str = "",
        context_files: list = None,
        use_cache: bool = True,
    ) -> Review:
        code_hash = cls.get_code_hash(code, language=language, intent=intent)

        if use_cache:
            cached = db.query(Review).filter(
                Review.user_id == user_id,
                Review.code_hash == code_hash,
                Review.language == language,
                Review.project_id == project_id,
            ).first()
            if cached:
                return cached

        redacted_code, _ = SecretDetector.redact(code)
        secret_issues = SecretDetector.to_issues(code)
        final_code, _ = cls.smart_truncate(redacted_code)

        rag_context = extra_context or ""
        rag_files = list(context_files or [])
        if not rag_context and project_id and rag_service.is_available():
            rag_context, rag_files = rag_service.retrieve_context(final_code, project_id)

        review_title = title or cls._generate_title(code, language)

        review = Review(
            user_id=user_id,
            project_id=project_id,
            title=review_title,
            code_hash=code_hash,
            language=language,
            status="running",
            agent_statuses={},
            code_content=redacted_code,
            code_excerpt=redacted_code[:500],
            started_at=datetime.now(timezone.utc),
            ai_enabled=bool(settings.GEMINI_API_KEY or settings.GROQ_API_KEY or settings.OPENROUTER_API_KEY),
            rag_context_used=rag_files,
        )
        db.add(review)
        db.flush()

        result = orchestrator.run_review(
            final_code,
            language=language,
            intent=intent or "",
            context=rag_context,
        )
        if secret_issues:
            result.setdefault("issues", []).extend(secret_issues)
        return cls._finalize_and_save(db, review, final_code, result, project_id=project_id)

    @staticmethod
    def _generate_title(code: str, language: str) -> str:
        for line in code.strip().split("\n"):
            line = line.strip()
            if line.startswith("def "):
                func_name = line.replace("def ", "").split("(")[0]
                return f"{func_name} review"
            if line.startswith("class "):
                class_name = line.replace("class ", "").split(":")[0].split("(")[0]
                return f"{class_name} review"
        return f"{language.capitalize()} code review"

    @classmethod
    def get_review(cls, db: Session, review_id: int, user_id: int):
        review = db.query(Review).filter(Review.id == review_id).first()
        if not review:
            return None
        if review.user_id == user_id:
            return review
        if review.project_id and cls.verify_project_access(db, review.project_id, user_id):
            return review
        return None

    @classmethod
    def get_user_reviews(cls, db: Session, user_id: int, page: int = 1, page_size: int = 10):
        member_project_ids = [
            row[0] for row in db.query(ProjectMember.project_id).filter(ProjectMember.user_id == user_id).all()
        ]
        query = db.query(Review)
        if member_project_ids:
            query = query.filter(
                (Review.user_id == user_id) | (Review.project_id.in_(member_project_ids))
            )
        else:
            query = query.filter(Review.user_id == user_id)

        query = query.order_by(Review.created_at.desc())
        total = query.count()
        reviews = query.offset((page - 1) * page_size).limit(page_size).all()
        return reviews, total

    @classmethod
    def delete_review(cls, db: Session, review_id: int, user_id: int) -> bool:
        review = db.query(Review).filter(Review.id == review_id, Review.user_id == user_id).first()
        if not review:
            return False
        project_id = review.project_id
        db.delete(review)
        db.flush()
        if project_id:
            project = db.query(Project).filter(Project.id == project_id).first()
            if project:
                stats = (
                    db.query(func.count(Review.id), func.avg(Review.code_health_score))
                    .filter(Review.project_id == project_id)
                    .first()
                )
                project.total_reviews = stats[0] if stats else 0
                project.avg_health_score = round(float(stats[1])) if stats and stats[1] is not None else 0
        db.commit()
        return True

    @classmethod
    def retry_review(cls, db: Session, review_id: int, user_id: int) -> Review:
        review = cls.get_review(db, review_id, user_id)
        if not review:
            return None

        for issue in list(review.issues):
            db.delete(issue)
        for ac in list(review.attack_chains):
            db.delete(ac)
        db.flush()

        raw_code = review.code_content or ""
        redacted_code, _ = SecretDetector.redact(raw_code)
        secret_issues = SecretDetector.to_issues(raw_code)
        final_code, _ = cls.smart_truncate(redacted_code)

        result = orchestrator.run_review(final_code, language=review.language or "python")
        if secret_issues:
            result.setdefault("issues", []).extend(secret_issues)
        return cls._finalize_and_save(db, review, final_code, result, project_id=review.project_id)

    @classmethod
    def get_dashboard_summary(cls, db: Session, user_id: int) -> dict:
        reviews, total = cls.get_user_reviews(db, user_id, page=1, page_size=50)

        if not reviews:
            return {
                "kpis": {
                    "total_reviews": 0,
                    "avg_health_score": 0,
                    "total_issues": 0,
                    "critical_and_high": 0,
                    "avg_coverage": 0,
                },
                "health_trend": [],
                "attention_items": [],
                "latest_agents": [],
                "recent_reviews": [],
                "activity": [],
                "insights": {
                    "top_cwes": [],
                    "agent_issue_counts": {"security": 0, "performance": 0, "quality": 0, "logic": 0, "local_rules": 0},
                    "language_counts": [],
                },
            }

        avg_health = round(sum(r.code_health_score or 0 for r in reviews) / len(reviews), 1)
        avg_coverage = round(sum(r.coverage or 0 for r in reviews) / len(reviews))
        total_issues = sum(r.total_issues_found or 0 for r in reviews)
        crit_high = sum((r.critical_issues or 0) + (r.high_issues or 0) for r in reviews)

        # Chronological trend (last 12 reviews)
        trend_reviews = list(reversed(reviews[:12]))
        health_trend = [
            {
                "date": r.created_at.strftime("%b %d") if r.created_at else f"#{r.id}",
                "score": round(r.code_health_score or 0, 1),
                "title": r.title or f"Review #{r.id}",
            }
            for r in trend_reviews
        ]

        # Attention items (highest severity recent issues)
        attention_items = []
        severity_rank = {"critical": 0, "high": 1, "medium": 2, "low": 3}
        recent_issues = []
        cwe_counter = Counter()
        agent_counter = Counter()
        lang_counter = Counter()
        provider_counter = Counter()
        total_tokens = total_llm_calls = total_fallbacks = 0
        total_verified = total_dismissed = 0
        latency_samples = []

        for r in reviews:
            lang_counter[r.language or "unknown"] += 1
            if r.processing_time_ms:
                latency_samples.append(r.processing_time_ms)
            statuses = r.agent_statuses or {}
            tel = statuses.get("telemetry")
            if isinstance(tel, dict):
                total_tokens += int(tel.get("total_tokens", 0) or 0)
                total_llm_calls += int(tel.get("llm_calls", 0) or 0)
                total_fallbacks += int(tel.get("fallbacks", 0) or 0)
                for prov, cnt in (tel.get("providers") or {}).items():
                    provider_counter[prov] += int(cnt or 0)
            ver = statuses.get("verifier")
            if isinstance(ver, dict):
                total_verified += int(ver.get("verified", 0) or 0)
                total_dismissed += int(ver.get("dismissed", 0) or 0)
            for issue in r.issues:
                if issue.cwe_reference:
                    cwe_counter[issue.cwe_reference] += 1
                for ag in (issue.agent_name or "unknown").split(","):
                    agent_counter[ag.strip()] += 1
                if r in reviews[:10]:
                    recent_issues.append((severity_rank.get(issue.severity, 4), r, issue))

        recent_issues.sort(key=lambda item: item[0])
        for _, r, issue in recent_issues[:5]:
            attention_items.append({
                "review_id": r.id,
                "severity": issue.severity,
                "title": issue.title,
                "location": f"{r.title or f'Review #{r.id}'}" + (f" · line {issue.line_start}" if issue.line_start else ""),
                "agent": issue.agent_name,
            })

        latest = reviews[0]
        agent_meta = [
            ("security", "Security Agent", "Threat detection"),
            ("performance", "Performance Agent", "Runtime efficiency"),
            ("quality", "Quality Agent", "Maintainability"),
            ("logic", "Logic Agent", "Intent consistency"),
        ]
        latest_agents = []
        for aid, name, resp in agent_meta:
            st = (latest.agent_statuses or {}).get(aid, {})
            status_val = st.get("status", "failed")
            latest_agents.append({
                "id": aid,
                "name": name,
                "responsibility": resp,
                "status": "complete" if status_val == "completed" else "failed",
                "findings": len(st.get("issues", [])) if status_val == "completed" else 0,
            })

        recent_rows = [
            {
                "id": r.id,
                "projectName": r.title or f"Review #{r.id}",
                "language": r.language or "python",
                "healthScore": round(r.code_health_score or 0, 1),
                "issueCount": r.total_issues_found or 0,
                "coverage": round(r.coverage or 0),
                "status": r.status or "completed",
                "date": r.created_at.strftime("%b %d, %H:%M") if r.created_at else "N/A",
            }
            for r in reviews[:8]
        ]

        activity = [
            {
                "id": r.id,
                "message": f"Reviewed \"{r.title or f'Review #{r.id}'}\" — {r.total_issues_found or 0} issues",
                "time": r.created_at.isoformat() if r.created_at else "",
                "score": round(r.code_health_score or 0),
                "critical": r.critical_issues or 0,
            }
            for r in reviews[:6]
        ]

        return {
            "kpis": {
                "total_reviews": total,
                "avg_health_score": avg_health,
                "total_issues": total_issues,
                "critical_and_high": crit_high,
                "avg_coverage": avg_coverage,
                "latest_coverage": round(latest.coverage or 0),
            },
            "health_trend": health_trend,
            "attention_items": attention_items,
            "latest_review_id": latest.id,
            "latest_agents": latest_agents,
            "recent_reviews": recent_rows,
            "activity": activity,
            "insights": {
                "top_cwes": [{"cwe": k, "count": v} for k, v in cwe_counter.most_common(6)],
                "agent_issue_counts": {
                    "security": agent_counter.get("security", 0),
                    "performance": agent_counter.get("performance", 0),
                    "quality": agent_counter.get("quality", 0),
                    "logic": agent_counter.get("logic", 0),
                    "local_rules": agent_counter.get("local_rules", 0),
                    "secret_scanner": agent_counter.get("secret_scanner", 0),
                },
                "language_counts": [{"language": k, "count": v} for k, v in lang_counter.most_common(6)],
                "telemetry": {
                    "total_llm_calls": total_llm_calls,
                    "total_tokens": total_tokens,
                    "avg_latency_ms": round(sum(latency_samples) / len(latency_samples)) if latency_samples else 0,
                    "fallback_count": total_fallbacks,
                    "fallback_rate": round(total_fallbacks / total_llm_calls * 100, 1) if total_llm_calls else 0.0,
                    "provider_usage": [{"provider": k, "count": v} for k, v in provider_counter.most_common(6)],
                    "verifier_verified": total_verified,
                    "verifier_dismissed": total_dismissed,
                },
            },
        }
