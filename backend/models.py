from datetime import datetime
from enum import Enum
from uuid import uuid4

from sqlalchemy import (
    Boolean, Column, Date, DateTime, Enum as SQLEnum,
    ForeignKey, Index, Integer, JSON, String, Text,
    UniqueConstraint
)
from sqlalchemy.orm import declarative_base
from geoalchemy2 import Geometry


Base = declarative_base()


def new_id():
    return str(uuid4())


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


class NotificationStatus(str, Enum):
    PENDING = "PENDING"
    SENT = "SENT"
    FAILED = "FAILED"


def enum_column(enum_class, name):
    return SQLEnum(
        enum_class,
        name=name,
        native_enum=False,
        validate_strings=True,
    )


class User(Base):
    __tablename__ = "users"

    id = Column(String(64), primary_key=True, default=new_id)
    name = Column(String(255), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    phone = Column(String(32))
    role = Column(enum_column(UserRole, "user_role"), nullable=False,
                  default=UserRole.CITIZEN)
    department = Column(String(255))
    contractor_id = Column(String(64), ForeignKey("contractors.id"))
    is_active = Column(Boolean, nullable=False, default=True)
    is_email_verified = Column(Boolean, nullable=False, default=False)
    last_location = Column(Geometry("POINT", srid=4326))
    location_updated_at = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), nullable=False,
                        default=datetime.utcnow)


class Contractor(Base):
    __tablename__ = "contractors"

    id = Column(String(64), primary_key=True, default=new_id)
    name = Column(String(255), nullable=False)
    company_name = Column(String(255), nullable=False)
    registration_id = Column(String(128), unique=True, nullable=False)
    contact_email = Column(String(255), nullable=False)
    contact_phone = Column(String(32), nullable=False)
    city = Column(String(128), nullable=False, default="Vadodara")
    created_at = Column(DateTime(timezone=True), nullable=False,
                        default=datetime.utcnow)


class Project(Base):
    __tablename__ = "projects"

    id = Column(String(64), primary_key=True, default=new_id)
    project_name = Column(String(255), nullable=False)
    project_type = Column(String(128), nullable=False)
    description = Column(Text, nullable=False)
    department = Column(String(255), nullable=False)
    city = Column(String(128), nullable=False, default="Vadodara", index=True)
    affected_road = Column(String(255), nullable=False)
    location_name = Column(String(255), nullable=False)

    geometry = Column(Geometry("LINESTRING", srid=4326), nullable=False)
    center_point = Column(Geometry("POINT", srid=4326), nullable=False)

    start_date = Column(Date, nullable=False)
    planned_end_date = Column(Date, nullable=False)
    approved_end_date = Column(Date)
    actual_end_date = Column(Date)

    status = Column(
        enum_column(ProjectStatus, "project_status"),
        nullable=False,
        default=ProjectStatus.UPCOMING,
    )
    traffic_impact = Column(
        enum_column(TrafficImpactLevel, "traffic_impact"),
        nullable=False,
        default=TrafficImpactLevel.POSSIBLE,
    )

    is_verified = Column(Boolean, nullable=False, default=False)
    is_demo_data = Column(Boolean, nullable=False, default=False)
    source_url = Column(String(1024))
    source_reference = Column(String(255), nullable=False)
    source_record_id = Column(String(64), ForeignKey("source_records.id"))
    last_verified_at = Column(DateTime(timezone=True))

    is_official_closure_confirmed = Column(Boolean, nullable=False, default=False)
    closure_details = Column(Text)
    diversion_route = Column(Text)

    assigned_contractor_id = Column(String(64), ForeignKey("contractors.id"))
    before_photo_url = Column(String(1024))
    completion_photo_url = Column(String(1024))

    created_at = Column(DateTime(timezone=True), nullable=False,
                        default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False,
                        default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        Index("idx_projects_geometry_gist", "geometry", postgresql_using="gist"),
        Index("idx_projects_center_gist", "center_point", postgresql_using="gist"),
        Index("idx_projects_city_status", "city", "status"),
        Index("idx_projects_start_date", "start_date"),
    )


class ExtensionRequest(Base):
    __tablename__ = "extension_requests"

    id = Column(String(64), primary_key=True, default=new_id)
    project_id = Column(String(64), ForeignKey("projects.id"), nullable=False)
    contractor_id = Column(String(64), ForeignKey("contractors.id"), nullable=False)
    current_deadline = Column(Date, nullable=False)
    proposed_deadline = Column(Date, nullable=False)
    reason = Column(String(64), nullable=False)
    reason_details = Column(Text, nullable=False)
    evidence_url = Column(String(1024))
    status = Column(
        enum_column(ExtensionStatus, "extension_status"),
        nullable=False,
        default=ExtensionStatus.PENDING,
    )
    requested_at = Column(DateTime(timezone=True), nullable=False,
                          default=datetime.utcnow)
    reviewed_by = Column(String(64), ForeignKey("users.id"))
    reviewed_at = Column(DateTime(timezone=True))
    reviewer_remarks = Column(Text)


class DeadlineCheck(Base):
    __tablename__ = "deadline_checks"

    id = Column(String(64), primary_key=True, default=new_id)
    project_id = Column(String(64), ForeignKey("projects.id"), nullable=False)
    contractor_id = Column(String(64), ForeignKey("contractors.id"), nullable=False)
    confirmed_on_schedule = Column(Boolean, nullable=False)
    remarks = Column(Text)
    checked_at = Column(DateTime(timezone=True), nullable=False,
                        default=datetime.utcnow)


class CompletionSubmission(Base):
    __tablename__ = "completion_submissions"

    id = Column(String(64), primary_key=True, default=new_id)
    project_id = Column(String(64), ForeignKey("projects.id"), nullable=False)
    contractor_id = Column(String(64), ForeignKey("contractors.id"), nullable=False)
    evidence_url = Column(String(1024), nullable=False)
    remarks = Column(Text, nullable=False)
    submitted_at = Column(DateTime(timezone=True), nullable=False,
                          default=datetime.utcnow)
    verified_by = Column(String(64), ForeignKey("users.id"))
    verified_at = Column(DateTime(timezone=True))
    approved = Column(Boolean)


class InspectionRecord(Base):
    __tablename__ = "inspection_records"

    id = Column(String(64), primary_key=True, default=new_id)
    project_id = Column(String(64), ForeignKey("projects.id"), nullable=False)
    inspection_month = Column(Integer, nullable=False)
    inspection_date = Column(Date, nullable=False)
    photo_url = Column(String(1024), nullable=False)
    condition = Column(String(32), nullable=False)
    issue_detected = Column(Boolean, nullable=False, default=False)
    issue_type = Column(String(64))
    remarks = Column(Text, nullable=False)
    inspector_name = Column(String(255), nullable=False)
    inspector_id = Column(String(64), ForeignKey("users.id"))
    location = Column(Geometry("POINT", srid=4326), nullable=False)

    __table_args__ = (
        UniqueConstraint("project_id", "inspection_month",
                         name="uq_project_inspection_month"),
    )


class RoadDamage(Base):
    __tablename__ = "road_damage"

    id = Column(String(64), primary_key=True, default=new_id)
    project_id = Column(String(64), ForeignKey("projects.id"))
    road_name = Column(String(255), nullable=False)
    location = Column(Geometry("POINT", srid=4326), nullable=False)
    damage_type = Column(String(64), nullable=False)
    severity = Column(String(32), nullable=False)
    detected_date = Column(Date, nullable=False)
    photo_url = Column(String(1024))
    status = Column(String(32), nullable=False, default="REPORTED")
    remarks = Column(Text, nullable=False)
    reported_by = Column(String(64), ForeignKey("users.id"))
    assigned_contractor = Column(String(255))
    repair_deadline = Column(Date)
    verified_by = Column(String(64), ForeignKey("users.id"))
    resolved_at = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), nullable=False,
                        default=datetime.utcnow)

    __table_args__ = (
        Index("idx_road_damage_location_gist", "location",
              postgresql_using="gist"),
        Index("idx_road_damage_status", "status"),
    )


class DataSource(Base):
    __tablename__ = "data_sources"

    id = Column(String(64), primary_key=True, default=new_id)
    name = Column(String(255), nullable=False)
    organization = Column(String(255), nullable=False)
    city = Column(String(128), nullable=False, default="Vadodara")
    source_url = Column(String(1024), nullable=False, unique=True)
    source_type = Column(String(64), nullable=False)
    is_active = Column(Boolean, nullable=False, default=True)
    check_interval_hours = Column(Integer, nullable=False, default=24)
    last_checked_at = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), nullable=False,
                        default=datetime.utcnow)


class SyncRun(Base):
    __tablename__ = "sync_runs"

    id = Column(String(64), primary_key=True, default=new_id)
    source_id = Column(String(64), ForeignKey("data_sources.id"), nullable=False)
    started_at = Column(DateTime(timezone=True), nullable=False,
                        default=datetime.utcnow)
    finished_at = Column(DateTime(timezone=True))
    status = Column(String(32), nullable=False, default="RUNNING")
    records_found = Column(Integer, nullable=False, default=0)
    records_imported = Column(Integer, nullable=False, default=0)
    error_message = Column(Text)


class SourceRecord(Base):
    __tablename__ = "source_records"

    id = Column(String(64), primary_key=True, default=new_id)
    source_id = Column(String(64), ForeignKey("data_sources.id"), nullable=False)
    external_id = Column(String(255), nullable=False)
    title = Column(String(512), nullable=False)
    source_url = Column(String(1024), nullable=False)
    published_at = Column(DateTime(timezone=True))
    raw_content = Column(Text)
    extracted_data = Column(JSON)
    verification_status = Column(String(32), nullable=False, default="UNREVIEWED")
    confidence_score = Column(Integer)
    created_at = Column(DateTime(timezone=True), nullable=False,
                        default=datetime.utcnow)

    __table_args__ = (
        UniqueConstraint("source_id", "external_id",
                         name="uq_source_external_record"),
    )


class NotificationSubscription(Base):
    __tablename__ = "notification_subscriptions"

    id = Column(String(64), primary_key=True, default=new_id)
    user_id = Column(String(64), ForeignKey("users.id"), nullable=False)
    city = Column(String(128), nullable=False, default="Vadodara")
    location = Column(Geometry("POINT", srid=4326))
    radius_meters = Column(Integer, nullable=False, default=500)
    push_enabled = Column(Boolean, nullable=False, default=True)
    email_enabled = Column(Boolean, nullable=False, default=False)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), nullable=False,
                        default=datetime.utcnow)

    __table_args__ = (
        Index("idx_notification_location_gist", "location",
              postgresql_using="gist"),
    )


class UserDevice(Base):
    __tablename__ = "user_devices"

    id = Column(String(64), primary_key=True, default=new_id)
    user_id = Column(String(64), ForeignKey("users.id"), nullable=False)
    device_token = Column(String(512), unique=True, nullable=False)
    platform = Column(String(32), nullable=False)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), nullable=False,
                        default=datetime.utcnow)


class NotificationDelivery(Base):
    __tablename__ = "notification_deliveries"

    id = Column(String(64), primary_key=True, default=new_id)
    user_id = Column(String(64), ForeignKey("users.id"), nullable=False)
    project_id = Column(String(64), ForeignKey("projects.id"), nullable=False)
    notification_type = Column(String(64), nullable=False)
    status = Column(
        enum_column(NotificationStatus, "notification_status"),
        nullable=False,
        default=NotificationStatus.PENDING,
    )
    scheduled_for = Column(DateTime(timezone=True), nullable=False)
    sent_at = Column(DateTime(timezone=True))
    error_message = Column(Text)

    __table_args__ = (
        UniqueConstraint("user_id", "project_id", "notification_type",
                         name="uq_user_project_notification"),
    )


class UserSession(Base):
    __tablename__ = "user_sessions"

    id = Column(String(64), primary_key=True, default=new_id)
    user_id = Column(String(64), ForeignKey("users.id"), nullable=False)
    refresh_token_hash = Column(String(255), nullable=False, unique=True)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    revoked_at = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), nullable=False,
                        default=datetime.utcnow)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String(64), primary_key=True, default=new_id)
    user_id = Column(String(64), nullable=False)
    user_name = Column(String(255), nullable=False)
    user_role = Column(String(32), nullable=False)
    action = Column(String(64), nullable=False)
    entity_type = Column(String(64), nullable=False)
    entity_id = Column(String(64), nullable=False)
    summary = Column(Text, nullable=False)
    old_data = Column(JSON)
    new_data = Column(JSON)
    timestamp = Column(DateTime(timezone=True), nullable=False,
                       default=datetime.utcnow, index=True)


class DeviceInstallation(Base):
    __tablename__ = "device_installations"

    installation_id = Column(String(64), primary_key=True)
    city = Column(String(128), nullable=False, default="Vadodara")
    platform = Column(String(32), nullable=False, default="unknown")
    push_token = Column(String(512), nullable=True, unique=True)
    notifications_enabled = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), nullable=False,
                        default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False,
                        default=datetime.utcnow, onupdate=datetime.utcnow)


class DeviceNotificationDelivery(Base):
    __tablename__ = "device_notification_deliveries"

    id = Column(String(64), primary_key=True, default=new_id)
    installation_id = Column(
        String(64), ForeignKey("device_installations.installation_id"),
        nullable=False
    )
    project_id = Column(String(64), ForeignKey("projects.id"), nullable=False)
    notification_type = Column(String(64), nullable=False)
    status = Column(String(32), nullable=False, default="PENDING")
    scheduled_for = Column(DateTime(timezone=True), nullable=False)
    sent_at = Column(DateTime(timezone=True))
    error_message = Column(Text)

    __table_args__ = (
        UniqueConstraint(
            "installation_id", "project_id", "notification_type",
            name="uq_device_project_notification"
        ),
    )


class SourceRecordNotification(Base):
    __tablename__ = "source_record_notifications"

    id = Column(String(64), primary_key=True, default=new_id)
    installation_id = Column(
        String(64),
        ForeignKey("device_installations.installation_id"),
        nullable=False,
    )
    source_record_id = Column(
        String(64),
        ForeignKey("source_records.id"),
        nullable=False,
    )
    status = Column(String(32), nullable=False, default="PENDING")
    scheduled_for = Column(DateTime(timezone=True), nullable=False)
    sent_at = Column(DateTime(timezone=True))
    error_message = Column(Text)

    __table_args__ = (
        UniqueConstraint(
            "installation_id",
            "source_record_id",
            name="uq_device_source_record_notification",
        ),
    )
