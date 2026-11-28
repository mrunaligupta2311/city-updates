"""
CITY UPDATES - PostgreSQL & PostGIS Domain Models (SQLAlchemy ORM + GeoAlchemy2)
Authoritative civic infrastructure schema for Vadodara, Gujarat, India.
"""

from datetime import datetime
from enum import Enum
from sqlalchemy import (
    Column,
    String,
    Boolean,
    DateTime,
    Date,
    Integer,
    ForeignKey,
    Text,
    Enum as SQLEnum,
    Index,
)
from sqlalchemy.orm import declarative_base, relationship
from geoalchemy2 import Geometry

Base = declarative_base()


class UserRole(str, Enum):
    CITIZEN = "CITIZEN"
    GOVERNMENT = "GOVERNMENT"
    CONTRACTOR = "CONTRACTOR"
    ADMIN = "ADMIN"


class ProjectStatus(str, Enum):
    UPCOMING = "UPCOMING"
    ONGOING = "ONGOING"
    COMPLETED = "COMPLETED"


class TrafficImpactLevel(str, Enum):
    NONE = "NONE"
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    POSSIBLE = "POSSIBLE"
    ROAD_CLOSED = "ROAD_CLOSED"


class ExtensionStatus(str, Enum):
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"


class User(Base):
    __tablename__ = "users"

    id = Column(String(64), primary_key=True)
    name = Column(String(255), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    phone = Column(String(32), nullable=True)
    role = Column(SQLEnum(UserRole), nullable=False, default=UserRole.CITIZEN)
    department = Column(String(255), nullable=True)
    contractor_id = Column(String(64), ForeignKey("contractors.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class Contractor(Base):
    __tablename__ = "contractors"

    id = Column(String(64), primary_key=True)
    name = Column(String(255), nullable=False)
    company_name = Column(String(255), nullable=False)
    registration_id = Column(String(128), unique=True, nullable=False, index=True)
    contact_email = Column(String(255), nullable=False)
    contact_phone = Column(String(32), nullable=False)
    city = Column(String(128), default="Vadodara", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    projects = relationship("Project", back_populates="contractor")


class Project(Base):
    __tablename__ = "projects"

    id = Column(String(64), primary_key=True)
    project_name = Column(String(255), nullable=False)
    project_type = Column(String(128), nullable=False)
    description = Column(Text, nullable=False)
    department = Column(String(255), nullable=False)
    city = Column(String(128), default="Vadodara", nullable=False, index=True)
    affected_road = Column(String(255), nullable=False)
    location_name = Column(String(255), nullable=False)

    # PostGIS Geospatial Linestring (SRID 4326 - WGS 84)
    # GIST Spatial index created automatically
    geometry = Column(Geometry(geometry_type="LINESTRING", srid=4326), nullable=False)
    center_point = Column(Geometry(geometry_type="POINT", srid=4326), nullable=False)

    # Historical Dates Preservation
    start_date = Column(Date, nullable=False)
    planned_end_date = Column(Date, nullable=False)  # Immutable original tender deadline
    approved_end_date = Column(Date, nullable=True)  # Revised deadline approved by Government
    actual_end_date = Column(Date, nullable=True)  # Verified completion date

    status = Column(SQLEnum(ProjectStatus), default=ProjectStatus.UPCOMING, nullable=False)
    traffic_impact = Column(SQLEnum(TrafficImpactLevel), default=TrafficImpactLevel.POSSIBLE, nullable=False)

    # Official verification and sources
    is_verified = Column(Boolean, default=False, nullable=False)
    is_demo_data = Column(Boolean, default=True, nullable=False)
    source_url = Column(String(512), nullable=True)
    source_reference = Column(String(255), nullable=False)
    last_verified_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Official closure information (Strictly only if confirmed!)
    is_official_closure_confirmed = Column(Boolean, default=False, nullable=False)
    closure_details = Column(Text, nullable=True)
    diversion_route = Column(Text, nullable=True)

    # Contractor Assignment
    assigned_contractor_id = Column(String(64), ForeignKey("contractors.id"), nullable=True)
    contractor = relationship("Contractor", back_populates="projects")

    # Quality & Monitoring Photos
    before_photo_url = Column(String(512), nullable=True)
    completion_photo_url = Column(String(512), nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # PostGIS Spatial Index
    __table_args__ = (
        Index("idx_projects_geometry_gist", "geometry", postgresql_using="gist"),
        Index("idx_projects_center_gist", "center_point", postgresql_using="gist"),
    )


class ExtensionRequest(Base):
    __tablename__ = "extension_requests"

    id = Column(String(64), primary_key=True)
    project_id = Column(String(64), ForeignKey("projects.id"), nullable=False, index=True)
    contractor_id = Column(String(64), ForeignKey("contractors.id"), nullable=False)
    current_deadline = Column(Date, nullable=False)
    proposed_deadline = Column(Date, nullable=False)
    reason = Column(String(64), nullable=False)
    reason_details = Column(Text, nullable=False)
    evidence_url = Column(String(512), nullable=True)
    status = Column(SQLEnum(ExtensionStatus), default=ExtensionStatus.PENDING, nullable=False)
    requested_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    reviewed_by = Column(String(255), nullable=True)
    reviewed_at = Column(DateTime, nullable=True)
    reviewer_remarks = Column(Text, nullable=True)


class InspectionRecord(Base):
    __tablename__ = "inspection_records"

    id = Column(String(64), primary_key=True)
    project_id = Column(String(64), ForeignKey("projects.id"), nullable=False, index=True)
    inspection_month = Column(Integer, nullable=False)  # 0 to 12
    inspection_date = Column(Date, nullable=False)
    photo_url = Column(String(512), nullable=False)
    condition = Column(String(32), nullable=False)
    issue_detected = Column(Boolean, default=False, nullable=False)
    issue_type = Column(String(64), nullable=True)
    remarks = Column(Text, nullable=False)
    inspector_name = Column(String(255), nullable=False)
    location = Column(Geometry(geometry_type="POINT", srid=4326), nullable=False)


class RoadDamage(Base):
    __tablename__ = "road_damage"

    id = Column(String(64), primary_key=True)
    project_id = Column(String(64), ForeignKey("projects.id"), nullable=True)
    road_name = Column(String(255), nullable=False)
    location = Column(Geometry(geometry_type="POINT", srid=4326), nullable=False)
    damage_type = Column(String(64), nullable=False)
    severity = Column(String(32), nullable=False)
    detected_date = Column(Date, nullable=False)
    photo_url = Column(String(512), nullable=False)
    status = Column(String(32), default="REPORTED", nullable=False)
    remarks = Column(Text, nullable=False)
    reported_by = Column(String(255), nullable=False)
    assigned_contractor = Column(String(255), nullable=True)
    repair_deadline = Column(Date, nullable=True)

    __table_args__ = (
        Index("idx_road_damage_location_gist", "location", postgresql_using="gist"),
    )


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), nullable=False, index=True)
    user_name = Column(String(255), nullable=False)
    user_role = Column(String(32), nullable=False)
    action = Column(String(64), nullable=False, index=True)
    entity_type = Column(String(32), nullable=False)
    entity_id = Column(String(64), nullable=False, index=True)
    summary = Column(Text, nullable=False)
    old_data = Column(Text, nullable=True)
    new_data = Column(Text, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
