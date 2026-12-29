"""Strict Pydantic validation schemas for multi-agent LLM outputs."""
from typing import List, Literal, Optional
from pydantic import BaseModel, Field, field_validator


SeverityLevel = Literal["critical", "high", "medium", "low"]


class AgentIssueSchema(BaseModel):
    severity: SeverityLevel = "medium"
    confidence: float = Field(default=0.75, ge=0.0, le=1.0)
    title: str = Field(min_length=2, max_length=500)
    description: str = ""
    evidence: str = ""
    why_it_matters: str = ""
    assumptions: List[str] = Field(default_factory=list)
    suggested_fix: str = ""
    cwe_reference: Optional[str] = None
    line_number: Optional[int] = None
    needs_human_review: bool = True

    @field_validator("severity", mode="before")
    @classmethod
    def normalize_severity(cls, v):
        s = str(v or "medium").strip().lower()
        return s if s in ("critical", "high", "medium", "low") else "medium"

    @field_validator("confidence", mode="before")
    @classmethod
    def clamp_confidence(cls, v):
        try:
            f = float(v)
        except (TypeError, ValueError):
            return 0.7
        return max(0.0, min(1.0, round(f, 3)))

    @field_validator("line_number", mode="before")
    @classmethod
    def parse_line_number(cls, v):
        if v is None or v == "":
            return None
        try:
            n = int(v)
            return n if n > 0 else None
        except (TypeError, ValueError):
            return None

    @field_validator("assumptions", mode="before")
    @classmethod
    def normalize_assumptions(cls, v):
        if isinstance(v, list):
            return [str(x) for x in v]
        if isinstance(v, str) and v.strip():
            return [v.strip()]
        return []


class AttackChainSchema(BaseModel):
    entry_point: str = ""
    steps: List[str] = Field(default_factory=list)
    impact: str = ""
    severity: SeverityLevel = "high"

    @field_validator("severity", mode="before")
    @classmethod
    def normalize_severity(cls, v):
        s = str(v or "high").strip().lower()
        return s if s in ("critical", "high", "medium", "low") else "high"


class AgentOutputSchema(BaseModel):
    status: str = "completed"
    issues: List[AgentIssueSchema] = Field(default_factory=list)
    attack_chains: List[AttackChainSchema] = Field(default_factory=list)


def validate_agent_output(raw: dict) -> dict:
    """Validate and normalize raw LLM JSON into clean issue/attack_chain dicts."""
    if not isinstance(raw, dict):
        return {"issues": [], "attack_chains": [], "dropped": 0}

    valid_issues = []
    dropped = 0
    for item in raw.get("issues", []) if isinstance(raw.get("issues"), list) else []:
        try:
            parsed = AgentIssueSchema.model_validate(item)
            valid_issues.append(parsed.model_dump())
        except Exception:
            dropped += 1

    valid_chains = []
    for chain in raw.get("attack_chains", []) if isinstance(raw.get("attack_chains"), list) else []:
        try:
            parsed = AttackChainSchema.model_validate(chain)
            if parsed.entry_point and parsed.impact:
                valid_chains.append(parsed.model_dump())
        except Exception:
            continue

    return {"issues": valid_issues, "attack_chains": valid_chains, "dropped": dropped}
