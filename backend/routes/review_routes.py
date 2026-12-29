import asyncio
import html
import json
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from fastapi.responses import JSONResponse, StreamingResponse, HTMLResponse
from sqlalchemy.orm import Session
from database import get_db
from models.schemas import ReviewRequest, GitHubReviewRequest
from models.project import Project
from models.team import ProjectMember
from models.review import Review
from middleware.auth_middleware import get_current_user
from middleware.rate_limiter import rate_limiter
from services.review_service import ReviewService
from services.health_scorer import HealthScorer
from services.github_service import GitHubService
from services.context_service import RepoContextBuilder
from services.rag_service import rag_service
from services.secret_detector import SecretDetector

router = APIRouter(prefix="/api/reviews", tags=["Reviews"])


@router.get("/dashboard/summary")
def dashboard_summary(
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user),
):
    return ReviewService.get_dashboard_summary(db, user_id)


@router.post("/")
def create_review(
    req: ReviewRequest,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user),
):
    rate_limiter.check(f"review:{user_id}", limit=15)
    if req.project_id and not ReviewService.verify_project_access(db, req.project_id, user_id):
        raise HTTPException(status_code=403, detail="You do not have access to this project")

    intent = (req.intent or req.pr_description or "").strip()
    review = ReviewService.create_review(
        db,
        user_id,
        req.code,
        req.language,
        req.project_id,
        req.title,
        intent=intent,
    )
    return build_review_response(review)


@router.post("/stream")
async def stream_review(
    req: ReviewRequest,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user),
):
    rate_limiter.check(f"stream:{user_id}", limit=15)
    if req.project_id and not ReviewService.verify_project_access(db, req.project_id, user_id):
        raise HTTPException(status_code=403, detail="You do not have access to this project")

    intent = (req.intent or req.pr_description or "").strip()

    async def event_generator():
        yield f"data: {json.dumps({'event': 'secret_scan_started', 'message': 'Scanning for hardcoded secrets...'})}\n\n"
        await asyncio.sleep(0.15)

        redacted, secrets = SecretDetector.redact(req.code)
        secret_issues = SecretDetector.to_issues(req.code)
        final_code, was_truncated = ReviewService.smart_truncate(redacted)
        secret_msg = (
            f"Secret scan complete — {len(secrets)} secret(s) redacted before AI"
            if secrets else "Secret scan complete — no secrets detected"
        )
        yield f"data: {json.dumps({'event': 'secret_scan_complete', 'message': secret_msg, 'secrets': len(secrets)})}\n\n"

        rag_context = ""
        rag_files = []
        if req.project_id and rag_service.is_available():
            rag_context, rag_files = rag_service.retrieve_context(final_code, req.project_id)

        msg = "Code prepared for analysis" + (" (truncated to fit context limit)" if was_truncated else "")
        yield f"data: {json.dumps({'event': 'parser_complete', 'message': msg})}\n\n"

        agents = ["security", "performance", "quality", "logic"]
        agent_names = {
            "security": "Security Agent",
            "performance": "Performance Agent",
            "quality": "Quality Agent",
            "logic": "Logic Agent",
        }

        yield f"data: {json.dumps({'event': 'orchestrator_started', 'message': 'Launching 4 specialist agents in parallel...'})}\n\n"
        for agent in agents:
            yield f"data: {json.dumps({'event': 'agent_started', 'agent': agent, 'message': f'{agent_names[agent]} analyzing...'})}\n\n"

        from agents.orchestrator import orchestrator

        try:
            result = await asyncio.get_event_loop().run_in_executor(
                None,
                orchestrator.run_review,
                final_code,
                req.language,
                intent,
                rag_context,
            )
        except Exception:
            yield f"data: {json.dumps({'event': 'review_failed', 'message': 'Review engine encountered an error. Please try again.'})}\n\n"
            return

        for agent in agents:
            agent_result = result.get("agent_statuses", {}).get(agent, {})
            status = agent_result.get("status", "failed")
            if status == "completed":
                findings = len(agent_result.get("issues", []))
                yield f"data: {json.dumps({'event': 'agent_completed', 'agent': agent, 'message': f'{agent_names[agent]} complete — {findings} finding(s)', 'findings': findings})}\n\n"
            else:
                yield f"data: {json.dumps({'event': 'agent_failed', 'agent': agent, 'message': f'{agent_names[agent]} unavailable'})}\n\n"

        if result.get("verifier_summary", {}).get("status") == "completed":
            vs = result["verifier_summary"]
            v_msg = f"Critic Verifier checked {vs.get('reviewed', 0)} finding(s) — {vs.get('verified', 0)} verified, {vs.get('dismissed', 0)} dismissed"
            yield f"data: {json.dumps({'event': 'verifier_completed', 'message': v_msg})}\n\n"

        yield f"data: {json.dumps({'event': 'deduplication', 'message': 'Validating evidence & scoring code health...'})}\n\n"

        code_hash = ReviewService.get_code_hash(req.code, language=req.language, intent=intent)
        review_title = req.title or ReviewService._generate_title(req.code, req.language)
        review = Review(
            user_id=user_id,
            project_id=req.project_id,
            title=review_title,
            code_hash=code_hash,
            language=req.language,
            status="running",
            agent_statuses={},
            code_content=redacted,
            code_excerpt=redacted[:500],
            rag_context_used=rag_files,
            started_at=datetime.now(timezone.utc),
        )
        db.add(review)
        db.flush()

        if secret_issues:
            result.setdefault("issues", []).extend(secret_issues)
        review = ReviewService._finalize_and_save(db, review, final_code, result, project_id=req.project_id)

        yield f"data: {json.dumps({'event': 'review_complete', 'review_id': review.id, 'message': 'Review complete', 'health_score': review.code_health_score, 'total_issues': review.total_issues_found, 'coverage': review.coverage})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.post("/upload")
async def upload_project_files(
    files: list[UploadFile] = File(...),
    project_id: int = Form(default=None),
    project_name: str = Form(default=None),
    title: str = Form(default=None),
    intent: str = Form(default=""),
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user),
):
    rate_limiter.check(f"upload:{user_id}", limit=10)

    MAX_FILES = 50
    MAX_FILE_SIZE = 200000
    MAX_TOTAL_SIZE = 5000000
    ALLOWED_EXTENSIONS = {
        ".py", ".js", ".ts", ".jsx", ".tsx", ".java", ".go",
        ".php", ".rb", ".c", ".cpp", ".rs", ".diff", ".patch",
    }

    if not files:
        raise HTTPException(status_code=400, detail="No files uploaded")
    if len(files) > MAX_FILES:
        raise HTTPException(status_code=400, detail=f"Maximum {MAX_FILES} files allowed")

    actual_project_id = project_id
    if actual_project_id is not None:
        if not ReviewService.verify_project_access(db, actual_project_id, user_id):
            raise HTTPException(status_code=403, detail="You do not have access to this project")
    elif project_name:
        project = Project(user_id=user_id, name=project_name.strip(), description="Uploaded project")
        db.add(project)
        db.flush()
        db.add(ProjectMember(project_id=project.id, user_id=user_id, role="owner"))
        actual_project_id = project.id

    parsed_files = []
    file_metadata = []
    total_size = 0

    for file in files:
        filename = file.filename or ""
        ext = "." + filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
        if ext not in ALLOWED_EXTENSIONS:
            raise HTTPException(status_code=400, detail=f"Unsupported file type: {filename}")

        content = await file.read()
        file_size = len(content)
        total_size += file_size

        if file_size > MAX_FILE_SIZE:
            raise HTTPException(status_code=400, detail=f"File too large: {filename}")
        if total_size > MAX_TOTAL_SIZE:
            raise HTTPException(status_code=400, detail="Total size exceeds 5MB")

        text = content.decode("utf-8", errors="ignore")
        if "\x00" in text:
            raise HTTPException(status_code=400, detail=f"Binary content: {filename}")

        lang = ext.lstrip(".")
        if lang in ("diff", "patch"):
            lang = "diff"

        parsed_files.append({"path": filename, "content": text, "language": lang})
        file_metadata.append({
            "filename": filename,
            "language": lang,
            "size_bytes": file_size,
            "lines": len(text.split("\n")),
        })

    primary_files, supporting_files = RepoContextBuilder.prioritize_files(parsed_files, max_primary=6)
    repo_context, context_files = RepoContextBuilder.build_context(primary_files, supporting_files)

    full_code = "\n\n".join(f"// ===== FILE: {f['path']} =====\n{f['content']}" for f in primary_files)
    primary_lang = primary_files[0]["language"] if len(primary_files) == 1 else "multi"

    review = ReviewService.create_review(
        db=db,
        user_id=user_id,
        code=full_code,
        language=primary_lang,
        project_id=actual_project_id,
        title=title or project_name or f"Multi-file review ({len(file_metadata)} files)",
        intent=intent,
        extra_context=repo_context,
        context_files=context_files or [f["path"] for f in primary_files],
        use_cache=False,
    )

    response = build_review_response(review)
    response["files_uploaded"] = len(file_metadata)
    response["files_reviewed"] = file_metadata
    return response


@router.post("/github")
async def review_github_repo(
    req: GitHubReviewRequest,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user),
):
    rate_limiter.check(f"github:{user_id}", limit=6)

    project_id = req.project_id
    if project_id is not None and not ReviewService.verify_project_access(db, project_id, user_id):
        raise HTTPException(status_code=403, detail="You do not have access to this project")

    # Auto-detect GitHub Pull Request URL (/pull/123) vs full repository URL
    if GitHubService.parse_pr_url(req.repo_url):
        pr_data = await GitHubService.fetch_pr_diff(req.repo_url)
        if pr_data.get("error"):
            raise HTTPException(status_code=400, detail=pr_data["error"])

        if project_id is None:
            existing_project = (
                db.query(Project)
                .join(ProjectMember, ProjectMember.project_id == Project.id)
                .filter(
                    ProjectMember.user_id == user_id,
                    Project.repo_url == pr_data["repo_url"],
                )
                .first()
            )
            if existing_project:
                project_id = existing_project.id
            else:
                new_project = Project(
                    user_id=user_id,
                    name=pr_data["repo_name"],
                    description=f"GitHub repository ({pr_data['base_branch']})",
                    repo_url=pr_data["repo_url"],
                    language=pr_data.get("primary_language", "python"),
                )
                db.add(new_project)
                db.flush()
                db.add(ProjectMember(project_id=new_project.id, user_id=user_id, role="owner"))
                project_id = new_project.id

        intent = (req.intent or pr_data.get("pr_title") or "")
        if pr_data.get("pr_body"):
            intent = f"{intent}\n{pr_data['pr_body']}".strip()

        review_title = req.title or f"PR #{pr_data['pr_number']}: {pr_data['pr_title'][:120]}"
        review = ReviewService.create_review(
            db=db,
            user_id=user_id,
            code=pr_data["code"],
            language=pr_data.get("primary_language", "multi"),
            project_id=project_id,
            title=review_title,
            intent=intent,
            context_files=pr_data["files_analyzed"],
            use_cache=False,
        )
        response = build_review_response(review)
        response["mode"] = "pr_diff"
        response["project_id"] = project_id
        response["repo_name"] = pr_data["repo_name"]
        response["pr_number"] = pr_data["pr_number"]
        response["files_analyzed"] = pr_data["files_analyzed"]
        response["skipped_files"] = pr_data["skipped_files"]
        return response

    repo_data = await GitHubService.fetch_repo_with_metadata(req.repo_url, max_files=25)
    if repo_data.get("error"):
        raise HTTPException(status_code=400, detail=repo_data["error"])

    files = repo_data.get("files", [])
    if not files:
        raise HTTPException(status_code=400, detail="No supported source files found in repository")

    # Auto-create a project for the GitHub repo if none was selected
    if project_id is None:
        existing_project = (
            db.query(Project)
            .join(ProjectMember, ProjectMember.project_id == Project.id)
            .filter(
                ProjectMember.user_id == user_id,
                Project.repo_url == repo_data["repo_url"],
            )
            .first()
        )
        if existing_project:
            project_id = existing_project.id
        else:
            new_project = Project(
                user_id=user_id,
                name=repo_data["repo_name"],
                description=repo_data.get("description") or f"GitHub repository ({repo_data['default_branch']})",
                repo_url=repo_data["repo_url"],
                language=repo_data.get("primary_language", "python"),
            )
            db.add(new_project)
            db.flush()
            db.add(ProjectMember(project_id=new_project.id, user_id=user_id, role="owner"))
            project_id = new_project.id

    if project_id and rag_service.is_available():
        rag_service.index_files(project_id, files)

    primary_files, supporting_files = RepoContextBuilder.prioritize_files(files, max_primary=6)
    repo_context, context_files = RepoContextBuilder.build_context(primary_files, supporting_files)

    code_to_review = "\n\n".join(
        f"// ===== FILE: {f['path']} =====\n{f['content'][:1600]}"
        for f in primary_files
    )
    language = repo_data.get("primary_language") or (primary_files[0]["language"] if primary_files else "python")
    review_title = req.title or f"GitHub: {repo_data['repo_name']}"

    review = ReviewService.create_review(
        db=db,
        user_id=user_id,
        code=code_to_review,
        language=language,
        project_id=project_id,
        title=review_title,
        intent=req.intent or "",
        extra_context=repo_context,
        context_files=context_files + [f["path"] for f in primary_files],
        use_cache=False,
    )

    response = build_review_response(review)
    response["project_id"] = project_id
    response["repo_name"] = repo_data["repo_name"]
    response["branch"] = repo_data["default_branch"]
    response["total_code_files"] = repo_data["total_code_files"]
    response["files_analyzed"] = [f["path"] for f in primary_files]
    return response


@router.get("/")
def list_reviews(
    page: int = 1,
    page_size: int = 10,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user),
):
    reviews, total = ReviewService.get_user_reviews(db, user_id, page, page_size)
    return {
        "items": [
            {
                "id": r.id,
                "project_id": r.project_id,
                "title": r.title,
                "language": r.language,
                "status": r.status,
                "score": r.code_health_score,
                "coverage": r.coverage,
                "issues": r.total_issues_found,
                "critical_issues": r.critical_issues,
                "high_issues": r.high_issues,
                "medium_issues": r.medium_issues,
                "low_issues": r.low_issues,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in reviews
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/{review_id}")
def get_review(
    review_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user),
):
    review = ReviewService.get_review(db, review_id, user_id)
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")
    return build_review_response(review)


@router.delete("/{review_id}")
def delete_review(
    review_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user),
):
    success = ReviewService.delete_review(db, review_id, user_id)
    if not success:
        raise HTTPException(status_code=404, detail="Review not found")
    return {"message": "Review deleted"}


@router.post("/{review_id}/retry")
def retry_review(
    review_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user),
):
    existing = ReviewService.get_review(db, review_id, user_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Review not found")
    if existing.status != "failed":
        raise HTTPException(
            status_code=400,
            detail="Only failed reviews can be retried. Submit a new review to analyze updated code.",
        )
    review = ReviewService.retry_review(db, review_id, user_id)
    return build_review_response(review)


@router.get("/{review_id}/export")
def export_review(
    review_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user),
):
    review = ReviewService.get_review(db, review_id, user_id)
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")
    report = build_review_response(review)
    return JSONResponse(
        content=report,
        headers={"Content-Disposition": f"attachment; filename=codeforge-review-{review_id}.json"},
    )


@router.get("/{review_id}/pdf", response_class=HTMLResponse)
def export_pdf(
    review_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user),
):
    review = ReviewService.get_review(db, review_id, user_id)
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")

    sev_styles = {
        "critical": ("#b42343", "#fdf2f4", "#f5c2cd"),
        "high": ("#a65a0c", "#fff8ed", "#f5d7ab"),
        "medium": ("#7c580c", "#fefbf0", "#efe2b0"),
        "low": ("#2756a8", "#f1f6fd", "#c5d8f7"),
    }

    duration_sec = "—"
    if review.processing_time_ms:
        duration_sec = "<0.1s" if review.processing_time_ms < 100 else f"{review.processing_time_ms / 1000:.1f}s"

    verifier = (review.agent_statuses or {}).get("verifier")
    critic_html = ""
    if isinstance(verifier, dict) and verifier.get("status") == "completed":
        critic_html = f"""
        <div class="critic-bar">
            <strong>Critic Verification:</strong>
            {int(verifier.get('verified', 0) or 0)} verified &middot;
            {int(verifier.get('dismissed', 0) or 0)} false positive(s) dismissed
        </div>
        """

    issues_html = ""
    if review.issues:
        for idx, issue in enumerate(review.issues, start=1):
            sev = (issue.severity or "low").lower()
            fg, bg, bd = sev_styles.get(sev, sev_styles["low"])
            meta_parts = []
            if issue.line_start:
                meta_parts.append(f"Line {int(issue.line_start)}")
            if issue.agent_name:
                meta_parts.append(html.escape(issue.agent_name))
            if issue.cwe_reference:
                meta_parts.append(html.escape(issue.cwe_reference))
            conf_pct = f"{round(float(issue.confidence or 0) * 100)}% conf"
            meta_parts.append(conf_pct)
            meta_line = " &middot; ".join(meta_parts)

            diff_block = ""
            if issue.evidence or issue.suggested_fix:
                ev_row = (
                    f'<div class="diff-del"><span class="sig">-</span>{html.escape(issue.evidence)}</div>'
                    if issue.evidence
                    else ""
                )
                fix_row = (
                    f'<div class="diff-add"><span class="sig">+</span>{html.escape(issue.suggested_fix)}</div>'
                    if issue.suggested_fix
                    else ""
                )
                diff_block = f'<div class="diff-box">{ev_row}{fix_row}</div>'

            desc_html = (
                f'<p class="issue-desc">{html.escape(issue.description)}</p>'
                if issue.description
                else ""
            )

            issues_html += f"""
            <div class="issue-card">
                <div class="issue-head">
                    <div class="issue-title">
                        <span class="issue-idx">#{idx}</span>
                        <span>{html.escape(issue.title or 'Untitled finding')}</span>
                    </div>
                    <span class="sev-pill" style="color:{fg};background:{bg};border:1px solid {bd};">
                        {html.escape(sev.upper())}
                    </span>
                </div>
                <div class="issue-meta">{meta_line}</div>
                {desc_html}
                {diff_block}
            </div>
            """
    else:
        issues_html = """
        <div class="empty-box">
            No supported issues were detected in this review. Note that automated review cannot guarantee code is completely free of bugs or vulnerabilities.
        </div>
        """

    safe_title = html.escape(review.title or "Untitled Review")
    safe_lang = html.escape((review.language or "code").capitalize())
    date_obj = review.completed_at or review.created_at
    safe_date = html.escape(date_obj.strftime("%Y-%m-%d %H:%M UTC") if date_obj else "")
    score_val = round(float(review.code_health_score or 0))
    score_color = "#15845c" if score_val >= 85 else "#b36b0e" if score_val >= 65 else "#be2846"

    report_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8" />
    <title>CodeForge Report #{review.id} — {safe_title}</title>
    <style>
        @page {{ size: A4; margin: 14mm; }}
        * {{ box-sizing: border-box; }}
        body {{
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
            margin: 0;
            padding: 24px 28px;
            color: #1b1730;
            background: #ffffff;
            font-size: 12.5px;
            line-height: 1.5;
        }}
        .shell {{ max-width: 780px; margin: 0 auto; }}
        .print-bar {{
            display: flex;
            justify-content: flex-end;
            margin-bottom: 14px;
        }}
        .print-btn {{
            background: #6f48d6;
            color: #ffffff;
            border: none;
            border-radius: 8px;
            padding: 8px 16px;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
        }}
        .header {{
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            gap: 16px;
            padding-bottom: 14px;
            border-bottom: 2px solid #6f48d6;
            margin-bottom: 18px;
        }}
        .brand {{
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            color: #6f48d6;
            margin-bottom: 4px;
        }}
        h1 {{ font-size: 20px; margin: 0 0 4px 0; color: #1b1730; letter-spacing: -0.02em; }}
        .sub {{ font-size: 11px; color: #585070; }}
        .score-box {{
            text-align: right;
            padding: 8px 14px;
            border-radius: 10px;
            background: #f6f4fc;
            border: 1px solid #e0d8f0;
            white-space: nowrap;
        }}
        .score-num {{ font-size: 24px; font-weight: 800; line-height: 1.1; color: {score_color}; }}
        .score-lbl {{ font-size: 10px; color: #585070; text-transform: uppercase; letter-spacing: 0.06em; }}
        .kpi-row {{
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 10px;
            margin-bottom: 12px;
        }}
        .kpi {{
            padding: 10px 12px;
            border: 1px solid #e0d8f0;
            border-radius: 8px;
            background: #fbfaff;
        }}
        .kpi-val {{ font-size: 16px; font-weight: 700; color: #1b1730; }}
        .kpi-lbl {{ font-size: 10px; color: #6a6282; text-transform: uppercase; letter-spacing: 0.05em; }}
        .sev-strip {{
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            font-size: 11px;
            color: #585070;
            margin-bottom: 14px;
        }}
        .sev-chip {{
            padding: 3px 9px;
            border-radius: 999px;
            border: 1px solid #e0d8f0;
            background: #f6f4fc;
            font-weight: 600;
        }}
        .critic-bar {{
            padding: 8px 12px;
            border-radius: 8px;
            background: #eefaf5;
            border: 1px solid #bfead7;
            color: #136e4e;
            font-size: 11.5px;
            margin-bottom: 18px;
        }}
        h2 {{
            font-size: 13px;
            text-transform: uppercase;
            letter-spacing: 0.06em;
            color: #585070;
            margin: 18px 0 10px 0;
        }}
        .issue-card {{
            border: 1px solid #e0d8f0;
            border-radius: 10px;
            padding: 12px 14px;
            margin-bottom: 10px;
            background: #ffffff;
            break-inside: avoid;
            page-break-inside: avoid;
        }}
        .issue-head {{
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            gap: 10px;
            margin-bottom: 3px;
        }}
        .issue-title {{ font-weight: 700; font-size: 13px; color: #1b1730; }}
        .issue-idx {{ color: #6f48d6; font-family: monospace; margin-right: 6px; }}
        .sev-pill {{
            font-size: 9.5px;
            font-weight: 700;
            padding: 2px 8px;
            border-radius: 999px;
            letter-spacing: 0.04em;
            white-space: nowrap;
        }}
        .issue-meta {{ font-size: 10.5px; color: #6a6282; font-family: ui-monospace, Consolas, monospace; margin-bottom: 6px; }}
        .issue-desc {{ margin: 0 0 8px 0; color: #36304c; font-size: 11.5px; }}
        .diff-box {{
            border: 1px solid #e6e0f2;
            border-radius: 6px;
            overflow: hidden;
            font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
            font-size: 10.5px;
            line-height: 1.45;
        }}
        .diff-del {{ background: #fdf2f4; color: #9c1f3c; padding: 5px 9px; white-space: pre-wrap; word-break: break-word; }}
        .diff-add {{ background: #eefaf4; color: #136846; padding: 5px 9px; white-space: pre-wrap; word-break: break-word; border-top: 1px solid #e6e0f2; }}
        .sig {{ font-weight: 700; margin-right: 6px; }}
        .empty-box {{
            padding: 16px;
            border-radius: 10px;
            border: 1px solid #bfead7;
            background: #eefaf5;
            color: #136e4e;
            font-size: 12px;
        }}
        .footer {{
            margin-top: 22px;
            padding-top: 10px;
            border-top: 1px solid #e0d8f0;
            display: flex;
            justify-content: space-between;
            font-size: 10px;
            color: #6a6282;
        }}
        @media print {{
            body {{ padding: 0; }}
            .print-bar {{ display: none; }}
        }}
    </style>
</head>
<body>
    <div class="shell">
        <div class="print-bar">
            <button class="print-btn" onclick="window.print()">Print / Save PDF</button>
        </div>

        <div class="header">
            <div>
                <div class="brand">CodeForge Review Report</div>
                <h1>{safe_title}</h1>
                <div class="sub">Review #{review.id} &middot; {safe_lang} &middot; {safe_date}</div>
            </div>
            <div class="score-box">
                <div class="score-num">{score_val}<span style="font-size:13px;color:#6a6282;font-weight:500;">/100</span></div>
                <div class="score-lbl">Health Score</div>
            </div>
        </div>

        <div class="kpi-row">
            <div class="kpi">
                <div class="kpi-val">{review.total_issues_found or 0}</div>
                <div class="kpi-lbl">Findings</div>
            </div>
            <div class="kpi">
                <div class="kpi-val">{round(float(review.coverage or 0))}%</div>
                <div class="kpi-lbl">Agent Coverage</div>
            </div>
            <div class="kpi">
                <div class="kpi-val">{duration_sec}</div>
                <div class="kpi-lbl">Duration</div>
            </div>
            <div class="kpi">
                <div class="kpi-val">{safe_lang}</div>
                <div class="kpi-lbl">Language</div>
            </div>
        </div>

        <div class="sev-strip">
            <span class="sev-chip" style="color:#b42343;">Critical: {review.critical_issues or 0}</span>
            <span class="sev-chip" style="color:#a65a0c;">High: {review.high_issues or 0}</span>
            <span class="sev-chip" style="color:#7c580c;">Medium: {review.medium_issues or 0}</span>
            <span class="sev-chip" style="color:#2756a8;">Low: {review.low_issues or 0}</span>
        </div>

        {critic_html}

        <h2>Findings ({review.total_issues_found or 0})</h2>
        {issues_html}

        <div class="footer">
            <span>CodeForge &middot; Evidence-first multi-agent code review</span>
            <span>Assistive findings — human verification required</span>
        </div>
    </div>

    <script>
        window.onload = function() {{ setTimeout(function() {{ window.print(); }}, 200); }};
    </script>
</body>
</html>"""

    return HTMLResponse(content=report_html)


def build_review_response(review: Review):
    return {
        "review_id": review.id,
        "project_id": review.project_id,
        "title": review.title,
        "language": review.language,
        "status": review.status,
        "coverage": review.coverage,
        "code_health_score": review.code_health_score,
        "agent_statuses": review.agent_statuses,
        "health_breakdown": HealthScorer.get_breakdown(
            [{"severity": i.severity, "agent_name": i.agent_name} for i in review.issues]
        ),
        "total_issues": review.total_issues_found,
        "critical_issues": review.critical_issues,
        "high_issues": review.high_issues,
        "medium_issues": review.medium_issues,
        "low_issues": review.low_issues,
        "processing_time_ms": review.processing_time_ms,
        "ai_enabled": review.ai_enabled,
        "analysis_version": review.analysis_version,
        "parser_version": review.parser_version,
        "rag_context_used": review.rag_context_used,
        "created_at": review.created_at.isoformat() if review.created_at else None,
        "completed_at": review.completed_at.isoformat() if review.completed_at else None,
        "issues": [
            {
                "id": i.id,
                "agent_name": i.agent_name,
                "severity": i.severity,
                "confidence": i.confidence,
                "title": i.title,
                "description": i.description,
                "evidence": i.evidence,
                "why_it_matters": i.why_it_matters,
                "assumptions": i.assumptions,
                "suggested_fix": i.suggested_fix,
                "cwe_reference": i.cwe_reference,
                "line_start": i.line_start,
                "line_end": i.line_end,
                "needs_human_review": i.needs_human_review,
                "agents_count": i.agents_count,
            }
            for i in review.issues
        ],
        "attack_chains": [
            {
                "id": ac.id,
                "entry_point": ac.entry_point,
                "steps": ac.steps,
                "impact": ac.impact,
                "severity": ac.severity,
            }
            for ac in review.attack_chains
        ],
    }
