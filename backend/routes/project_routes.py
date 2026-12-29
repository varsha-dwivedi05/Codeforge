from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from database import get_db
from models.project import Project
from models.review import Review
from models.team import ProjectMember
from models.user import User
from models.schemas import ProjectCreate, ProjectUpdate, AddMemberRequest
from middleware.auth_middleware import get_current_user

router = APIRouter(prefix="/api/projects", tags=["Projects"])


def _get_membership(db: Session, project_id: int, user_id: int):
    return db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id,
        ProjectMember.user_id == user_id,
    ).first()


@router.post("/")
def create_project(
    req: ProjectCreate,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user),
):
    project = Project(
        user_id=user_id,
        name=req.name.strip(),
        description=req.description,
        repo_url=req.repo_url.strip() if req.repo_url else None,
        language=req.language,
    )
    db.add(project)
    db.flush()

    owner = ProjectMember(project_id=project.id, user_id=user_id, role="owner")
    db.add(owner)
    db.commit()
    db.refresh(project)

    return {
        "id": project.id,
        "name": project.name,
        "description": project.description,
        "repo_url": project.repo_url,
        "language": project.language,
        "total_reviews": project.total_reviews,
        "avg_health_score": project.avg_health_score,
        "created_at": project.created_at.isoformat() if project.created_at else None,
        "message": "Project created",
    }


@router.get("/")
def list_projects(
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user),
):
    rows = (
        db.query(Project, ProjectMember.role)
        .join(ProjectMember, ProjectMember.project_id == Project.id)
        .filter(ProjectMember.user_id == user_id)
        .order_by(Project.created_at.desc())
        .all()
    )

    items = []
    for p, role in rows:
        stats = (
            db.query(
                func.count(Review.id),
                func.avg(Review.code_health_score),
            )
            .filter(Review.project_id == p.id)
            .first()
        )
        member_count = (
            db.query(func.count(ProjectMember.id))
            .filter(ProjectMember.project_id == p.id)
            .scalar()
        ) or 0

        items.append({
            "id": p.id,
            "name": p.name,
            "description": p.description,
            "repo_url": p.repo_url,
            "language": p.language,
            "role": role,
            "member_count": member_count,
            "total_reviews": stats[0] if stats else 0,
            "avg_health_score": round(float(stats[1]), 1) if stats and stats[1] is not None else 0,
            "created_at": p.created_at.isoformat() if p.created_at else None,
        })

    return {"items": items}


@router.get("/{project_id}")
def get_project(
    project_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user),
):
    membership = _get_membership(db, project_id, user_id)
    if not membership:
        raise HTTPException(status_code=404, detail="Project not found")

    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    reviews = (
        db.query(Review)
        .filter(Review.project_id == project_id)
        .order_by(Review.created_at.desc())
        .limit(50)
        .all()
    )
    stats = (
        db.query(
            func.count(Review.id),
            func.avg(Review.code_health_score),
        )
        .filter(Review.project_id == project_id)
        .first()
    )
    total_reviews = stats[0] if stats else 0
    avg_score = round(float(stats[1]), 1) if stats and stats[1] is not None else 0

    return {
        "id": project.id,
        "name": project.name,
        "description": project.description,
        "repo_url": project.repo_url,
        "language": project.language,
        "role": membership.role,
        "total_reviews": total_reviews,
        "avg_health_score": avg_score,
        "created_at": project.created_at.isoformat() if project.created_at else None,
        "reviews": [
            {
                "id": r.id,
                "title": r.title,
                "language": r.language,
                "status": r.status,
                "score": r.code_health_score,
                "coverage": r.coverage,
                "issues": r.total_issues_found,
                "critical_issues": r.critical_issues,
                "high_issues": r.high_issues,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in reviews
        ],
    }


@router.patch("/{project_id}")
def update_project(
    project_id: int,
    req: ProjectUpdate,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user),
):
    membership = _get_membership(db, project_id, user_id)
    if not membership or membership.role != "owner":
        raise HTTPException(status_code=403, detail="Only project owner can update project")

    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    if req.name is not None:
        project.name = req.name.strip()
    if req.description is not None:
        project.description = req.description
    if req.repo_url is not None:
        project.repo_url = req.repo_url.strip() or None
    if req.language is not None:
        project.language = req.language

    db.commit()
    db.refresh(project)
    return {"message": "Project updated", "id": project.id}


@router.delete("/{project_id}")
def delete_project(
    project_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user),
):
    membership = _get_membership(db, project_id, user_id)
    if not membership or membership.role != "owner":
        raise HTTPException(status_code=403, detail="Only project owner can delete project")

    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    db.delete(project)
    db.commit()
    return {"message": "Project deleted"}


@router.post("/{project_id}/members")
def add_member(
    project_id: int,
    req: AddMemberRequest,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user),
):
    membership = _get_membership(db, project_id, user_id)
    if not membership or membership.role != "owner":
        raise HTTPException(status_code=403, detail="Only project owner can add members")

    user = db.query(User).filter(User.email == req.email.lower().strip()).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    existing = _get_membership(db, project_id, user.id)
    if existing:
        raise HTTPException(status_code=400, detail="User is already a member")

    member = ProjectMember(project_id=project_id, user_id=user.id, role="member", invited_by=user_id)
    db.add(member)
    db.commit()
    return {"message": "Member added"}


@router.get("/{project_id}/members")
def list_members(
    project_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user),
):
    membership = _get_membership(db, project_id, user_id)
    if not membership:
        raise HTTPException(status_code=403, detail="You are not a member of this project")

    members = (
        db.query(ProjectMember, User)
        .join(User, User.id == ProjectMember.user_id)
        .filter(ProjectMember.project_id == project_id)
        .all()
    )
    return {
        "items": [
            {"user_id": u.id, "full_name": u.full_name, "email": u.email, "role": m.role}
            for m, u in members
        ]
    }


@router.delete("/{project_id}/members/{member_user_id}")
def remove_member(
    project_id: int,
    member_user_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user),
):
    membership = _get_membership(db, project_id, user_id)
    if not membership or membership.role != "owner":
        raise HTTPException(status_code=403, detail="Only project owner can remove members")

    member = _get_membership(db, project_id, member_user_id)
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")

    if member.role == "owner":
        raise HTTPException(status_code=400, detail="Cannot remove project owner")

    db.delete(member)
    db.commit()
    return {"message": "Member removed"}