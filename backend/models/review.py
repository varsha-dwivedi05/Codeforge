from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Float, Boolean, JSON
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from database import Base


class Review(Base):
    __tablename__ = "reviews"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=True)
    title = Column(String(255), nullable=True)
    code_hash = Column(String(64), nullable=True, index=True)
    language = Column(String(50), default="python")
    status = Column(String(20), default="queued")
    code_health_score = Column(Float, default=0)
    coverage = Column(Float, default=0)
    total_issues_found = Column(Integer, default=0)
    critical_issues = Column(Integer, default=0)
    high_issues = Column(Integer, default=0)
    medium_issues = Column(Integer, default=0)
    low_issues = Column(Integer, default=0)
    agent_statuses = Column(JSON, default=dict)
    processing_time_ms = Column(Integer, default=0)
    error_code = Column(String(50), nullable=True)
    ai_enabled = Column(Boolean, default=True)
    analysis_version = Column(String(20), default="v0.3")
    parser_version = Column(String(20), default="tree-sitter")
    code_content = Column(Text, nullable=True)
    code_excerpt = Column(Text, nullable=True)
    rag_context_used = Column(JSON, default=list)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    started_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    user = relationship("User", back_populates="reviews")
    project = relationship("Project", back_populates="reviews")
    issues = relationship("Issue", back_populates="review", cascade="all, delete-orphan")
    attack_chains = relationship("AttackChain", back_populates="review", cascade="all, delete-orphan")


class Issue(Base):
    __tablename__ = "issues"

    id = Column(Integer, primary_key=True, index=True)
    review_id = Column(Integer, ForeignKey("reviews.id", ondelete="CASCADE"), nullable=False)
    agent_name = Column(String(50), nullable=False)
    severity = Column(String(20), nullable=False)
    confidence = Column(Float, default=0.0)
    title = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    evidence = Column(Text, nullable=True)
    why_it_matters = Column(Text, nullable=True)
    assumptions = Column(JSON, default=list)
    suggested_fix = Column(Text, nullable=True)
    cwe_reference = Column(String(50), nullable=True)
    line_start = Column(Integer, nullable=True)
    line_end = Column(Integer, nullable=True)
    needs_human_review = Column(Boolean, default=True)
    agents_count = Column(Integer, default=1)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    review = relationship("Review", back_populates="issues")


class AttackChain(Base):
    __tablename__ = "attack_chains"

    id = Column(Integer, primary_key=True, index=True)
    review_id = Column(Integer, ForeignKey("reviews.id", ondelete="CASCADE"), nullable=False)
    entry_point = Column(Text, nullable=False)
    steps = Column(JSON, nullable=False)
    impact = Column(Text, nullable=False)
    severity = Column(String(20), default="high")
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    review = relationship("Review", back_populates="attack_chains")