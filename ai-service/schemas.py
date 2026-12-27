"""Pydantic request/response schemas for 2Care AI API."""

from typing import List, Optional, Literal
from pydantic import BaseModel, Field


class TrajectoryRequest(BaseModel):
    symptoms: List[str] = Field(default_factory=list)
    age: int = Field(default=45, ge=1, le=120)
    durationDays: int = Field(default=1, ge=1, le=60)
    patientId: Optional[int] = None


class ConditionScore(BaseModel):
    name: str
    confidence: int
    driver: str


class TrajectoryResponse(BaseModel):
    conditions: List[ConditionScore]
    labels: List[str]
    trajectory: List[int]
    riskLevel: Literal["High", "Moderate", "Low"]
    windowText: str
    pipelineTrace: List[str] = Field(default_factory=list)


class TriageItem(BaseModel):
    id: str
    patient: str
    concern: str
    severity: Literal["Critical", "High", "Moderate", "Low"]
    confidence: int
    timeWindow: str
    score: int
    signal: str
    status: str
    source: Literal["ehr", "baseline"] = "baseline"


class RecommendationItem(BaseModel):
    id: str
    patient: str
    action: str
    window: str
    delayRisk: str
    safetyCheck: str
    guideline: str
    decision: Literal["pending", "approved", "deferred"]


class SilentFailureItem(BaseModel):
    id: str
    patient: str
    metric: str
    expected: str
    actual: str
    state: Literal["Alert", "Watch", "Stable"]
    note: str


class HospitalTwinRequest(BaseModel):
    inflowBoost: int = Field(default=20, ge=0, le=100)
    icuBeds: int = Field(default=40, ge=10, le=200)
    staffOnDuty: int = Field(default=28, ge=1, le=200)
    currentIcu: int = Field(default=28, ge=0)
    currentVent: int = Field(default=16, ge=0)
    currentWard: int = Field(default=94, ge=0)


class HospitalTwinResponse(BaseModel):
    currentIcu: int
    currentVent: int
    currentWard: int
    projectedIcu: int
    projectedVent: int
    projectedWard: int
    icuOccPct: int
    staffRatio: float
    status: Literal["Shortage Risk", "High Load", "Balanced"]
    recommendation: str


class FeedbackRequest(BaseModel):
    itemId: str
    itemType: Literal["triage", "recommendation"]
    decision: Literal["Approved", "Deferred", "approved", "deferred"]
    patient: Optional[str] = None
    notes: Optional[str] = None


class FeedbackResponse(BaseModel):
    saved: bool
    itemId: str
    decision: str
    totalRecorded: int


class McpCallRequest(BaseModel):
    name: str
    arguments: dict = Field(default_factory=dict)


class ChatRequest(BaseModel):
    role: Literal["patient", "doctor"] = "patient"
    message: str
    state: dict = Field(default_factory=dict)
    userId: Optional[int] = None
    userName: Optional[str] = None
    forceAnalyze: bool = False


class ChatResponse(BaseModel):
    reply: str
    quickReplies: List[str] = Field(default_factory=list)
    toolsUsed: List[str] = Field(default_factory=list)
    state: dict = Field(default_factory=dict)
    analysis: Optional[dict] = None
    dashboardUpdated: bool = False
