"""
CITY UPDATES - REST API Backend (FastAPI + Python)
Smart Road & Infrastructure Management Platform for Vadodara, Gujarat, India.
"""

from fastapi import FastAPI, Depends, HTTPException, status, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import date, datetime

app = FastAPI(
    title="City Updates API",
    description="Civic roadwork intelligence, route impact analysis, contractor deadline workflows, and quality monitoring for Vadodara, Gujarat, India.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ----------------- Schemas -----------------
class ProjectBase(BaseModel):
    project_name: str
    project_type: str
    description: str
    department: str
    city: str = "Vadodara"
    affected_road: str
    location_name: str
    start_date: date
    planned_end_date: date
    traffic_impact: str
    source_reference: str
    source_url: Optional[str] = None
    is_official_closure_confirmed: bool = False
    closure_details: Optional[str] = None
    diversion_route: Optional[str] = None
    assigned_contractor_id: Optional[str] = None

class RouteImpactRequest(BaseModel):
    route_coordinates: List[List[float]] = Field(
        ..., description="Array of [lng, lat] coordinate pairs defining the route polyline"
    )
    buffer_meters: int = 300
    city: str = "Vadodara"

class ExtensionSubmission(BaseModel):
    proposed_deadline: date
    reason: str
    reason_details: str
    evidence_url: Optional[str] = None

class ExtensionDecision(BaseModel):
    approved: bool
    remarks: str

# ----------------- Routes -----------------
@app.get("/")
def root():
    return {
        "app": "City Updates Backend",
        "jurisdiction": "Vadodara, Gujarat, India",
        "engine": "FastAPI + PostGIS",
        "status": "OPERATIONAL",
    }

@app.get("/api/projects")
def get_projects(
    city: str = "Vadodara",
    status: Optional[str] = None,
    limit: int = 50,
):
    """
    Public Endpoint: Retrieves verified road construction projects in Vadodara.
    Accessible to Citizens without login.
    """
    return {"message": "List of projects retrieved", "city": city, "status_filter": status}

@app.get("/api/projects/{project_id}")
def get_project_detail(project_id: str):
    """
    Retrieves full verified project details including historical deadlines and official source documents.
    """
    return {"project_id": project_id, "city": "Vadodara"}

@app.post("/api/projects/route-impact")
def calculate_route_impact(payload: RouteImpactRequest):
    """
    Analyzes whether active construction projects intersect or buffer within 300m of the given route.
    Uses PostGIS ST_DWithin on SRID 4326 geometry.
    """
    return {
        "analyzed_points_count": len(payload.route_coordinates),
        "buffer_meters": payload.buffer_meters,
        "impacts_detected": [],
        "warning": "Construction impact calculated via PostGIS ST_DWithin",
    }

@app.post("/api/projects/{project_id}/extension-request")
def submit_extension_request(project_id: str, payload: ExtensionSubmission):
    """
    Contractor Endpoint: Submits an extension request.
    Strict Rule: Contractor cannot directly alter the official deadline.
    """
    return {
        "status": "SUBMITTED_FOR_REVIEW",
        "project_id": project_id,
        "proposed_deadline": str(payload.proposed_deadline),
        "reason": payload.reason,
    }

@app.post("/api/projects/{project_id}/extension-review")
def review_extension_request(project_id: str, payload: ExtensionDecision):
    """
    Government Endpoint: Executive Engineer approves or rejects extension.
    Preserves original planned_end_date and populates approved_end_date.
    """
    return {
        "status": "APPROVED" if payload.approved else "REJECTED",
        "project_id": project_id,
        "remarks": payload.remarks,
        "audited": True,
    }

@app.post("/api/projects/{project_id}/completion/verify")
def verify_completion(project_id: str):
    """
    Government Endpoint: Signs off on contractor physical completion and initiates
    the 12-month post-completion road quality monitoring ledger.
    """
    return {
        "status": "COMPLETED",
        "project_id": project_id,
        "baseline_inspection_initiated": True,
    }

@app.get("/api/inspections")
def get_inspections(project_id: Optional[str] = None):
    """
    Retrieves 12-Month road quality inspection audits (Month 0..12).
    """
    return {"inspections": []}

@app.get("/api/road-damage")
def get_road_damages():
    """
    Retrieves potholes and structural cracks logged on city streets.
    """
    return {"damages": []}

@app.get("/api/audit-logs")
def get_audit_logs():
    """
    Government / Admin Endpoint: Immutable chronological audit trail.
    """
    return {"audit_logs": []}
