"""
City Updates API
Phase 1: Citizen-only civic roadwork intelligence platform.
"""

import hashlib
import html
import ipaddress
import json
import logging
import re
import socket
from datetime import date, datetime, timedelta, timezone
from html.parser import HTMLParser
from urllib.parse import urlparse

import requests
from fastapi import (
    FastAPI, Depends, HTTPException, Query, BackgroundTasks, Request
)
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, EmailStr, field_validator
from sqlalchemy import select, insert, update, delete, func, and_
from sqlalchemy.exc import IntegrityError

from config import settings
from database import SessionLocal, engine
from models import Base, DeviceInstallation, SourceRecordNotification
from security import (
    hash_password, verify_password, hash_token,
    create_access_token, create_refresh_token,
    get_current_user,
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("city_updates")

app = FastAPI(
    title="City Updates API",
    description="Citizen roadwork intelligence and civic reporting platform.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)

T = Base.metadata.tables

def table(name):
    if name not in T:
        raise RuntimeError(f"Database table missing: {name}")
    return T[name]

def serialize(row):
    if row is None:
        return None
    result = dict(row)
    for key, value in result.items():
        if isinstance(value, (date, datetime)):
            result[key] = value.isoformat()
    return result

def audit(db, user, action, entity_type, entity_id=None, summary=None,
          old_data=None, new_data=None):
    logs = table("audit_logs")
    db.execute(insert(logs).values(
        user_id=user.get("id") if user else None,
        user_name=user.get("name", "System") if user else "System",
        user_role="CITIZEN" if user else "SYSTEM",
        action=action,
        entity_type=entity_type,
        entity_id=str(entity_id) if entity_id else None,
        summary=summary,
        old_data=old_data,
        new_data=new_data,
    ))

def require_user(user=Depends(get_current_user)):
    return user

def ensure_citizen(user):
    if str(user.get("role", "")).upper() not in ("CITIZEN", "USER"):
        raise HTTPException(403, "Phase 1 supports citizen accounts only.")

class RegisterInput(BaseModel):
    name: str = Field(min_length=2, max_length=255)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

class LoginInput(BaseModel):
    email: EmailStr
    password: str

class RefreshInput(BaseModel):
    refresh_token: str

class LocationInput(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)

class SubscriptionInput(BaseModel):
    city: str = Field(default="Vadodara", min_length=2, max_length=100)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    radius_meters: int = Field(default=500, ge=100, le=50000)
    push_enabled: bool = True
    email_enabled: bool = False

class DeviceInput(BaseModel):
    device_token: str = Field(min_length=10, max_length=512)
    platform: str = Field(min_length=2, max_length=32)

class DevicePushInput(BaseModel):
    push_token: str = Field(min_length=10, max_length=512)
    notifications_enabled: bool = True


class DeviceInstallationInput(BaseModel):
    installation_id: str = Field(min_length=16, max_length=64)
    city: str = Field(min_length=2, max_length=128)
    platform: str = Field(default="unknown", max_length=32)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)


class DamageInput(BaseModel):
    road_name: str = Field(min_length=2, max_length=255)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    damage_type: str = Field(min_length=2, max_length=100)
    severity: str = Field(default="MEDIUM", max_length=32)
    remarks: str = Field(min_length=2, max_length=2000)
    photo_url: str | None = None

class RouteImpactInput(BaseModel):
    route_coordinates: list[list[float]] = Field(min_length=2, max_length=10000)
    buffer_meters: int = Field(default=300, ge=25, le=5000)
    city: str = Field(default="Vadodara", min_length=2, max_length=100)

    @field_validator("route_coordinates")
    @classmethod
    def validate_route_coordinates(cls, coordinates):
        for point in coordinates:
            if len(point) != 2:
                raise ValueError("Each coordinate must be [longitude, latitude].")
            longitude, latitude = point
            if not (-180 <= longitude <= 180 and -90 <= latitude <= 90):
                raise ValueError("Invalid route coordinate.")
        return coordinates

class SourceInput(BaseModel):
    name: str = Field(min_length=2, max_length=255)
    organization: str = Field(min_length=2, max_length=255)
    source_url: str
    source_type: str = "GOVERNMENT_PORTAL"
    city: str = "Vadodara"
    check_interval_hours: int = Field(default=24, ge=1, le=168)


# Anonymous report protection: maximum 5 reports per client per hour.
import time
from collections import defaultdict, deque

anonymous_report_limits = defaultdict(deque)

def enforce_anonymous_report_limit(request: Request):
    client = request.client.host if request.client else "unknown"
    now = time.monotonic()
    window = anonymous_report_limits[client]

    while window and now - window[0] > 3600:
        window.popleft()

    if len(window) >= 5:
        raise HTTPException(
            status_code=429,
            detail="Report limit reached. Please try again later."
        )

    window.append(now)


def current_user_or_401(user):
    ensure_citizen(user)
    return user

@app.get("/")
def root():
    return {
        "app": "City Updates",
        "status": "operational",
        "phase": 1,
        "supported_role": "CITIZEN",
        "jurisdiction": "Vadodara, Gujarat, India",
    }

@app.get("/health")
def health():
    try:
        with SessionLocal() as db:
            db.execute(select(func.now()))
        return {"status": "healthy", "database": "connected"}
    except Exception:
        logger.exception("Health check failed")
        raise HTTPException(503, "Database unavailable")

# ---------------- AUTHENTICATION ----------------

@app.post("/api/auth/register", status_code=201)
def register(payload: RegisterInput):
    users = table("users")
    email = payload.email.lower().strip()

    with SessionLocal() as db:
        existing = db.execute(
            select(users.c.id).where(func.lower(users.c.email) == email)
        ).first()

        if existing:
            raise HTTPException(409, "Email is already registered.")

        values = {
            "name": payload.name.strip(),
            "email": email,
            "password_hash": hash_password(payload.password),
            "role": "CITIZEN",
            "is_active": True,
            "is_email_verified": False,
        }

        try:
            result = db.execute(insert(users).values(**values))
            user_id = result.inserted_primary_key[0]
            audit(db, None, "USER_REGISTERED", "USER", user_id)
            db.commit()
        except IntegrityError:
            db.rollback()
            raise HTTPException(409, "Unable to register this account.")

        return {
            "message": "Account created. Email verification is not yet configured.",
            "user_id": str(user_id),
            "role": "CITIZEN",
        }

@app.post("/api/auth/login")
def login(payload: LoginInput):
    users = table("users")
    sessions = table("user_sessions")
    email = payload.email.lower().strip()

    with SessionLocal() as db:
        user = db.execute(
            select(users).where(func.lower(users.c.email) == email)
        ).mappings().first()

        if (
            not user or not user["is_active"]
            or not user["password_hash"]
            or not verify_password(payload.password, user["password_hash"])
        ):
            raise HTTPException(401, "Incorrect email or password.")

        ensure_citizen(user)

        refresh = create_refresh_token()
        expires = datetime.now(timezone.utc) + timedelta(days=30)

        db.execute(insert(sessions).values(
            user_id=user["id"],
            refresh_token_hash=hash_token(refresh),
            expires_at=expires,
        ))
        audit(db, user, "LOGIN", "USER", user["id"])
        db.commit()

        return {
            "access_token": create_access_token(str(user["id"])),
            "refresh_token": refresh,
            "token_type": "bearer",
            "user": {
                "id": str(user["id"]),
                "name": user["name"],
                "email": user["email"],
                "role": "CITIZEN",
            },
        }

@app.post("/api/auth/refresh")
def refresh_token(payload: RefreshInput):
    sessions = table("user_sessions")
    users = table("users")
    token_hash = hash_token(payload.refresh_token)
    now = datetime.now(timezone.utc)

    with SessionLocal() as db:
        session = db.execute(
            select(sessions).where(
                sessions.c.refresh_token_hash == token_hash,
                sessions.c.revoked_at.is_(None),
                sessions.c.expires_at > now,
            )
        ).mappings().first()

        if not session:
            raise HTTPException(401, "Refresh token is invalid or expired.")

        user = db.execute(
            select(users).where(users.c.id == session["user_id"])
        ).mappings().first()

        if not user or not user["is_active"]:
            raise HTTPException(401, "Account unavailable.")

        new_refresh = create_refresh_token()
        db.execute(update(sessions).where(
            sessions.c.id == session["id"]
        ).values(
            refresh_token_hash=hash_token(new_refresh),
            expires_at=now + timedelta(days=30),
        ))
        db.commit()

        return {
            "access_token": create_access_token(str(user["id"])),
            "refresh_token": new_refresh,
            "token_type": "bearer",
        }

@app.post("/api/auth/logout")
def logout(user=Depends(require_user)):
    sessions = table("user_sessions")
    with SessionLocal() as db:
        db.execute(update(sessions).where(
            sessions.c.user_id == user["id"],
            sessions.c.revoked_at.is_(None),
        ).values(revoked_at=datetime.now(timezone.utc)))
        audit(db, user, "LOGOUT", "USER", user["id"])
        db.commit()
    return {"message": "Logged out."}

@app.get("/api/auth/me")
def me(user=Depends(require_user)):
    return {
        "id": str(user["id"]),
        "name": user["name"],
        "email": user["email"],
        "role": "CITIZEN",
        "is_email_verified": user["is_email_verified"],
    }

# ---------------- USER PROFILE & LOCATION ----------------

@app.patch("/api/users/me")
def update_profile(payload: dict, user=Depends(require_user)):
    allowed = {"name", "phone"}
    values = {k: v for k, v in payload.items() if k in allowed}

    if not values:
        raise HTTPException(400, "No valid profile fields supplied.")

    if "name" in values and (
        not isinstance(values["name"], str) or not values["name"].strip()
    ):
        raise HTTPException(400, "Invalid name.")

    with SessionLocal() as db:
        db.execute(update(table("users")).where(
            table("users").c.id == user["id"]
        ).values(**values))
        audit(db, user, "PROFILE_UPDATED", "USER", user["id"], new_data=values)
        db.commit()
    return {"message": "Profile updated."}

@app.put("/api/users/me/location")
def update_location(payload: LocationInput, user=Depends(require_user)):
    users = table("users")
    with SessionLocal() as db:
        db.execute(update(users).where(
            users.c.id == user["id"]
        ).values(
            last_location=func.ST_SetSRID(
                func.ST_MakePoint(payload.longitude, payload.latitude), 4326
            ),
            location_updated_at=datetime.now(timezone.utc),
        ))
        audit(db, user, "LOCATION_UPDATED", "USER", user["id"])
        db.commit()
    return {"message": "Location saved."}

@app.delete("/api/users/me/location")
def delete_location(user=Depends(require_user)):
    users = table("users")
    with SessionLocal() as db:
        db.execute(update(users).where(
            users.c.id == user["id"]
        ).values(last_location=None, location_updated_at=None))
        db.commit()
    return {"message": "Saved location removed."}

# ---------------- ROADWORK PROJECTS ----------------

@app.get("/api/projects")
def get_projects(
    city: str = "Vadodara",
    status_filter: str | None = Query(default=None, alias="status"),
    project_type: str | None = None,
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
):
    projects = table("projects")
    conditions = [
        func.lower(projects.c.city) == city.lower(),
        
        projects.c.is_demo_data.is_(False),
    ]

    if status_filter:
        conditions.append(projects.c.status == status_filter.upper())
    if project_type:
        conditions.append(projects.c.project_type == project_type)

    with SessionLocal() as db:
        rows = db.execute(
            select(projects).where(and_(*conditions))
            .order_by(projects.c.start_date.asc())
            .limit(limit).offset(offset)
        ).mappings().all()

        return {"count": len(rows), "projects": [serialize(r) for r in rows]}

@app.get("/api/projects/{project_id}")
def get_project(project_id: str):
    projects = table("projects")
    with SessionLocal() as db:
        row = db.execute(select(projects).where(
            projects.c.id == project_id,
            
            projects.c.is_demo_data.is_(False),
        )).mappings().first()

        if not row:
            raise HTTPException(404, "Project not found.")

        result = serialize(row)
        result["geometry_geojson"] = db.execute(
            select(func.ST_AsGeoJSON(projects.c.geometry)).where(
                projects.c.id == project_id
            )
        ).scalar()
        return result

@app.get("/api/projects/filters")
def project_filters(city: str = "Vadodara"):
    projects = table("projects")
    with SessionLocal() as db:
        types = db.execute(
            select(projects.c.project_type).where(
                func.lower(projects.c.city) == city.lower(),
                
                projects.c.is_demo_data.is_(False),
            ).distinct()
        ).scalars().all()
        statuses = db.execute(
            select(projects.c.status).where(
                func.lower(projects.c.city) == city.lower(),
                
                projects.c.is_demo_data.is_(False),
            ).distinct()
        ).scalars().all()
    return {"project_types": types, "statuses": statuses}

# ---------------- ROUTE IMPACT ----------------

@app.post("/api/projects/route-impact")
def route_impact(payload: RouteImpactInput):
    coords = payload.route_coordinates

    for point in coords:
        if len(point) < 2:
            raise HTTPException(400, "Each coordinate must be [longitude, latitude].")
        lng, lat = point[0], point[1]
        if not (-180 <= lng <= 180 and -90 <= lat <= 90):
            raise HTTPException(400, "Invalid route coordinate.")

    if len(coords) > 10000:
        raise HTTPException(400, "Route contains too many coordinates.")

    wkt = "LINESTRING(" + ",".join(
        f"{p[0]} {p[1]}" for p in coords
    ) + ")"

    projects = table("projects")
    route_geom = func.ST_GeomFromText(wkt, 4326)

    with SessionLocal() as db:
        distance = func.ST_Distance(
            projects.c.geometry.cast(__import__("geoalchemy2").Geography),
            route_geom.cast(__import__("geoalchemy2").Geography),
        )

        rows = db.execute(
            select(
                projects,
                distance.label("distance_meters"),
            ).where(
                func.lower(projects.c.city) == payload.city.lower(),
                
                projects.c.is_demo_data.is_(False),
                projects.c.geometry.is_not(None),
                func.ST_DWithin(
                    projects.c.geometry.cast(__import__("geoalchemy2").Geography),
                    route_geom.cast(__import__("geoalchemy2").Geography),
                    payload.buffer_meters,
                ),
            ).order_by(distance.asc())
        ).mappings().all()

        impacts = []
        for row in rows:
            item = serialize(row)
            item["distance_meters"] = round(float(row["distance_meters"]), 1)
            item["official_closure"] = bool(
                row["is_official_closure_confirmed"]
            )
            impacts.append(item)

        source_records = table("source_records")
        data_sources = table("data_sources")
        source_rows = db.execute(
            select(
                source_records.c.id,
                source_records.c.title,
                source_records.c.source_url,
                source_records.c.raw_content,
                source_records.c.extracted_data,
                source_records.c.verification_status,
                data_sources.c.name.label("source_name"),
                data_sources.c.last_checked_at,
            )
            .join(data_sources, data_sources.c.id == source_records.c.source_id)
            .where(
                data_sources.c.organization == "Vadodara Municipal Corporation"
            )
            .order_by(source_records.c.created_at.desc())
            .limit(300)
        ).mappings().all()

        citywide_notices = []
        for notice in source_rows:
            metadata = notice["extracted_data"] or {}
            category = metadata.get("category", "")
            if not (
                metadata.get("road_related") is True
                or category in {
                    "TENDER_NOTICE",
                    "COMPLETED_WORK_NOTICE",
                    "ROAD_INFRASTRUCTURE_NOTICE",
                    "INFRASTRUCTURE_GUARANTEE_REGISTER",
                }
            ):
                continue

            citywide_notices.append({
                "id": str(notice["id"]),
                "title": notice["title"],
                "source_url": notice["source_url"],
                "source_name": notice["source_name"],
                "category": category or "OFFICIAL_NOTICE",
                "excerpt": " ".join((notice["raw_content"] or "").split())[:350],
                "verification_status": notice["verification_status"] or "UNREVIEWED",
                "last_checked_at": notice["last_checked_at"].isoformat() if notice["last_checked_at"] else None,
                "route_geographically_confirmed": False,
            })
            if len(citywide_notices) >= 30:
                break

        return {
            "citywide_official_notices": citywide_notices,
            "impacts_detected": len(impacts),
            "buffer_meters": payload.buffer_meters,
            "traffic_data": "No live traffic data available.",
            "impacts": impacts,
            "warning": "Route impact includes all non-demo project geometry, not live traffic.",
        }

# ---------------- ROAD DAMAGE REPORTING ----------------

@app.post("/api/road-damage", status_code=201)
def report_road_damage(payload: DamageInput, request: Request):
    enforce_anonymous_report_limit(request)
    damages = table("road_damage")

    with SessionLocal() as db:
        result = db.execute(insert(damages).values(
            road_name=payload.road_name.strip(),
            location=func.ST_SetSRID(
                func.ST_MakePoint(payload.longitude, payload.latitude), 4326
            ),
            damage_type=payload.damage_type.strip().upper(),
            severity=payload.severity.upper(),
            detected_date=date.today(),
            photo_url=payload.photo_url,
            remarks=payload.remarks.strip(),
            reported_by=None,
            status="REPORTED",
        ))
        damage_id = result.inserted_primary_key[0]
        audit(
            db, None, "ANONYMOUS_ROAD_DAMAGE_REPORTED",
            "ROAD_DAMAGE", damage_id,
            summary=payload.road_name.strip(),
        )
        db.commit()

    return {
        "message": "Anonymous road damage report submitted.",
        "report_id": str(damage_id)
    }

@app.get("/api/road-damage")
def get_road_damage(
    city: str = "Vadodara",
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
):
    damages = table("road_damage")
    with SessionLocal() as db:
        rows = db.execute(
            select(
                damages,
                func.ST_Y(damages.c.location).label("latitude"),
                func.ST_X(damages.c.location).label("longitude"),
            ).where(
                damages.c.location.is_not(None)
            ).order_by(damages.c.created_at.desc())
            .limit(limit).offset(offset)
        ).mappings().all()

        reports = []
        for row in rows:
            item = serialize(row)
            item.pop("reported_by", None)
            item["latitude"] = row["latitude"]
            item["longitude"] = row["longitude"]
            reports.append(item)

        return {"reports": reports}



@app.post("/api/road-damage/route-impact")
def damaged_roads_on_route(payload: RouteImpactInput):
    coords = payload.route_coordinates

    if len(coords) > 10000:
        raise HTTPException(400, "Route contains too many coordinates.")

    for point in coords:
        if len(point) < 2:
            raise HTTPException(400, "Coordinates must be [longitude, latitude].")
        lng, lat = point[0], point[1]
        if not (-180 <= lng <= 180 and -90 <= lat <= 90):
            raise HTTPException(400, "Invalid route coordinate.")

    wkt = "LINESTRING(" + ",".join(
        f"{point[0]} {point[1]}" for point in coords
    ) + ")"
    route_geom = func.ST_GeomFromText(wkt, 4326)
    damages = table("road_damage")

    with SessionLocal() as db:
        rows = db.execute(
            select(
                damages.c.id,
                damages.c.road_name,
                damages.c.damage_type,
                damages.c.severity,
                damages.c.status,
                damages.c.remarks,
                damages.c.created_at,
                func.ST_Y(damages.c.location).label("latitude"),
                func.ST_X(damages.c.location).label("longitude"),
                func.ST_Distance(
                    damages.c.location.cast(
                        __import__("geoalchemy2").Geography
                    ),
                    route_geom.cast(__import__("geoalchemy2").Geography),
                ).label("distance_meters"),
            ).where(
                damages.c.location.is_not(None),
                func.ST_DWithin(
                    damages.c.location.cast(
                        __import__("geoalchemy2").Geography
                    ),
                    route_geom.cast(__import__("geoalchemy2").Geography),
                    payload.buffer_meters,
                ),
                damages.c.status.notin_(["RESOLVED", "CLOSED"]),
            ).order_by(damages.c.severity.desc())
        ).mappings().all()

        return {
            "count": len(rows),
            "buffer_meters": payload.buffer_meters,
            "damaged_roads": [
                {
                    "id": str(row["id"]),
                    "road_name": row["road_name"],
                    "damage_type": row["damage_type"],
                    "severity": row["severity"],
                    "status": row["status"],
                    "remarks": row["remarks"],
                    "latitude": row["latitude"],
                    "longitude": row["longitude"],
                    "distance_meters": round(float(row["distance_meters"]), 1),
                }
                for row in rows
            ],
        }

@app.get("/api/road-damage/{report_id}")
def get_damage_report(report_id: str):
    damages = table("road_damage")
    with SessionLocal() as db:
        row = db.execute(select(
            damages,
            func.ST_Y(damages.c.location).label("latitude"),
            func.ST_X(damages.c.location).label("longitude"),
        ).where(damages.c.id == report_id)).mappings().first()

        if not row:
            raise HTTPException(404, "Report not found.")

        result = serialize(row)
        result.pop("reported_by", None)
        result["latitude"] = row["latitude"]
        result["longitude"] = row["longitude"]
        return result


# ---------------- ANONYMOUS DEVICE REGISTRATION ----------------


@app.post("/api/device-installations")
def register_installation(payload: DeviceInstallationInput):
    with SessionLocal() as db:
        device = db.get(DeviceInstallation, payload.installation_id)

        # Existing installation: never change its locked city.
        if device:
            device.platform = payload.platform
            db.commit()
            db.refresh(device)
            return {
                "message": "Existing device verified.",
                "installation_id": device.installation_id,
                "city": device.city,
                "city_verified": True,
                "notifications_enabled": device.notifications_enabled,
            }

        # New installation requires GPS coordinates.
        if payload.latitude is None or payload.longitude is None:
            raise HTTPException(400, "GPS coordinates required.")

        try:
            response = requests.get(
                "https://nominatim.openstreetmap.org/reverse",
                params={
                    "format": "jsonv2",
                    "lat": payload.latitude,
                    "lon": payload.longitude,
                    "zoom": 12,
                },
                headers={"User-Agent": "CityUpdates/1.0"},
                timeout=12,
            )
            response.raise_for_status()
            address = response.json().get("address", {})
        except Exception:
            raise HTTPException(503, "City verification service unavailable.")

        state = str(address.get("state", "")).strip().lower()
        city_values = [
            address.get(key, "")
            for key in (
                "city", "town", "municipality", "district",
                "county", "state_district"
            )
        ]
        is_vadodara = any(
            "vadodara" in str(value).lower()
            for value in city_values
        )

        if state != "gujarat" or not is_vadodara:
            raise HTTPException(
                403,
                "City Updates is currently available only in Vadodara."
            )

        device = DeviceInstallation(
            installation_id=payload.installation_id,
            city="Vadodara",
            platform=payload.platform,
            notifications_enabled=False,
        )
        db.add(device)
        db.commit()
        db.refresh(device)

        return {
            "message": "City successfully verified and locked.",
            "installation_id": device.installation_id,
            "city": "Vadodara",
            "city_verified": True,
            "notifications_enabled": False,
        }


@app.put("/api/device-installations/{installation_id}/push")
def update_device_push(installation_id: str, payload: DevicePushInput):
    with SessionLocal() as db:
        device = db.get(DeviceInstallation, installation_id)
        if not device:
            raise HTTPException(404, "Device installation not found.")

        device.push_token = payload.push_token
        device.notifications_enabled = payload.notifications_enabled
        db.commit()

        return {"message": "Device notification settings updated."}

# ---------------- NOTIFICATION PREFERENCES ----------------

@app.get("/api/notifications/subscription")
def get_subscription(user=Depends(require_user)):
    subs = table("notification_subscriptions")
    with SessionLocal() as db:
        row = db.execute(select(subs).where(
            subs.c.user_id == user["id"],
            subs.c.is_active.is_(True),
        )).mappings().first()
        return {"subscription": serialize(row)}

@app.put("/api/notifications/subscription")
def save_subscription(payload: SubscriptionInput, user=Depends(require_user)):
    subs = table("notification_subscriptions")

    with SessionLocal() as db:
        existing = db.execute(select(subs).where(
            subs.c.user_id == user["id"],
            subs.c.is_active.is_(True),
        )).mappings().first()

        location = None
        if payload.latitude is not None and payload.longitude is not None:
            location = func.ST_SetSRID(
                func.ST_MakePoint(payload.longitude, payload.latitude), 4326
            )

        values = {
            "city": payload.city,
            "radius_meters": payload.radius_meters,
            "push_enabled": payload.push_enabled,
            "email_enabled": payload.email_enabled,
            "location": location,
            "is_active": True,
        }

        if existing:
            db.execute(update(subs).where(
                subs.c.id == existing["id"]
            ).values(**values))
        else:
            db.execute(insert(subs).values(
                user_id=user["id"], **values
            ))

        audit(db, user, "NOTIFICATION_PREFERENCES_UPDATED", "SUBSCRIPTION")
        db.commit()

    return {"message": "Notification preferences saved."}

@app.post("/api/notifications/device")
def register_device(payload: DeviceInput, user=Depends(require_user)):
    devices = table("user_devices")

    with SessionLocal() as db:
        existing = db.execute(select(devices).where(
            devices.c.user_id == user["id"],
            devices.c.device_token == payload.device_token,
        )).mappings().first()

        if existing:
            db.execute(update(devices).where(
                devices.c.id == existing["id"]
            ).values(platform=payload.platform, is_active=True))
        else:
            db.execute(insert(devices).values(
                user_id=user["id"],
                device_token=payload.device_token,
                platform=payload.platform,
                is_active=True,
            ))

        db.commit()

    return {"message": "Device registered."}

@app.delete("/api/notifications/device")
def unregister_device(device_token: str, user=Depends(require_user)):
    devices = table("user_devices")
    with SessionLocal() as db:
        db.execute(update(devices).where(
            devices.c.user_id == user["id"],
            devices.c.device_token == device_token,
        ).values(is_active=False))
        db.commit()
    return {"message": "Device unregistered."}

@app.get("/api/notifications/history")
def notification_history(user=Depends(require_user)):
    deliveries = table("notification_deliveries")
    with SessionLocal() as db:
        rows = db.execute(select(deliveries).where(
            deliveries.c.user_id == user["id"]
        ).order_by(deliveries.c.scheduled_for.desc()).limit(100)).mappings().all()
        return {"notifications": [serialize(r) for r in rows]}

# ---------------- GOVERNMENT SOURCE COLLECTION ----------------

class TextExtractor(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []

    def handle_data(self, data):
        clean = " ".join(data.split())
        if clean:
            self.parts.append(clean)

def validate_public_url(url):
    parsed = urlparse(url)
    if parsed.scheme != "https" or not parsed.hostname:
        raise ValueError("Only HTTPS source URLs are accepted.")

    host = parsed.hostname.lower()
    if host in ("localhost",) or host.endswith(".local"):
        raise ValueError("Local addresses are not allowed.")

    try:
        addresses = socket.getaddrinfo(host, 443, type=socket.SOCK_STREAM)
        for address in addresses:
            ip = ipaddress.ip_address(address[4][0])
            if not ip.is_global:
                raise ValueError("Private or non-public source address rejected.")
    except socket.gaierror:
        raise ValueError("Source host could not be resolved.")

def collect_source(source_id: str):
    sources = table("data_sources")
    records = table("source_records")
    runs = table("sync_runs")

    with SessionLocal() as db:
        source = db.execute(select(sources).where(
            sources.c.id == source_id,
            sources.c.is_active.is_(True),
        )).mappings().first()

        if not source:
            return {"error": "Source not found or inactive."}

        run_result = db.execute(insert(runs).values(
            source_id=source_id,
            started_at=datetime.now(timezone.utc),
            status="RUNNING",
        ))
        run_id = run_result.inserted_primary_key[0]
        db.commit()

    found = 0
    try:
        validate_public_url(source["source_url"])
        response = requests.get(
            source["source_url"],
            timeout=25,
            headers={"User-Agent": "CityUpdatesBot/1.0 (civic information collector)"},
        )
        response.raise_for_status()

        parser = TextExtractor()
        parser.feed(response.text)
        content = html.unescape(" ".join(parser.parts))
        content = content[:500000]

        external_id = hashlib.sha256(
            (source["source_url"] + content).encode()
        ).hexdigest()

        with SessionLocal() as db:
            existing = db.execute(select(records.c.id).where(
                records.c.source_id == source_id,
                records.c.external_id == external_id,
            )).first()

            if not existing:
                db.execute(insert(records).values(
                    source_id=source_id,
                    external_id=external_id,
                    title=source["name"],
                    source_url=source["source_url"],
                    raw_content=content,
                    extracted_data={
                        "collection_type": "raw_page_capture",
                        "requires_official_verification": True,
                    },
                    verification_status="UNREVIEWED",
                    confidence_score=0,
                ))
                found = 1

            db.execute(update(runs).where(
                runs.c.id == run_id
            ).values(
                finished_at=datetime.now(timezone.utc),
                status="COMPLETED",
                records_found=1,
                records_imported=found,
            ))
            db.execute(update(sources).where(
                sources.c.id == source_id
            ).values(last_checked_at=datetime.now(timezone.utc)))
            db.commit()

        return {"status": "COMPLETED", "new_records": found}

    except Exception as exc:
        logger.exception("Source collection failed: %s", source_id)
        with SessionLocal() as db:
            db.execute(update(runs).where(
                runs.c.id == run_id
            ).values(
                finished_at=datetime.now(timezone.utc),
                status="FAILED",
                error_message=str(exc)[:2000],
            ))
            db.commit()
        return {"status": "FAILED", "error": str(exc)}

@app.get("/api/sources")
def list_sources():
    sources = table("data_sources")
    with SessionLocal() as db:
        rows = db.execute(select(
            sources.c.id, sources.c.name, sources.c.organization,
            sources.c.city, sources.c.source_url, sources.c.source_type,
            sources.c.is_active, sources.c.last_checked_at,
        ).where(sources.c.is_active.is_(True))).mappings().all()
        return {"sources": [serialize(r) for r in rows]}



@app.get("/api/civic-updates")
def civic_updates(limit: int = Query(default=50, ge=1, le=100)):
    records = table("source_records")
    sources = table("data_sources")

    with SessionLocal() as db:
        rows = db.execute(
            select(
                records.c.id,
                records.c.title,
                records.c.source_url,
                records.c.published_at,
                records.c.raw_content,
                records.c.extracted_data,
                records.c.verification_status,
                records.c.created_at,
                sources.c.name.label("source_name"),
                sources.c.last_checked_at,
            )
            .join(sources, sources.c.id == records.c.source_id)
            .where(
                sources.c.organization == "Vadodara Municipal Corporation"
            )
            .order_by(records.c.created_at.desc())
            .limit(500)
        ).mappings().all()

    updates = []
    for row in rows:
        metadata = row["extracted_data"] or {}
        category = metadata.get("category", "")
        relevant = (
            metadata.get("road_related") is True
            or category in {
                "TENDER_NOTICE",
                "COMPLETED_WORK_NOTICE",
                "ROAD_INFRASTRUCTURE_NOTICE",
                "INFRASTRUCTURE_GUARANTEE_REGISTER",
            }
        )
        if not relevant:
            continue

        content = " ".join((row["raw_content"] or "").split())
        updates.append({
            "id": str(row["id"]),
            "title": row["title"],
            "source_url": row["source_url"],
            "source_name": row["source_name"],
            "category": category or "OFFICIAL_NOTICE",
            "excerpt": content[:350],
            "verification_status": row["verification_status"] or "UNREVIEWED",
            "published_at": row["published_at"].isoformat() if row["published_at"] else None,
            "last_checked_at": row["last_checked_at"].isoformat() if row["last_checked_at"] else None,
            "is_verified_project": False,
            "route_geographically_confirmed": False,
        })
        if len(updates) >= limit:
            break

    return {"count": len(updates), "updates": updates}


@app.get("/api/sources/records")
def source_records(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
):
    records = table("source_records")
    with SessionLocal() as db:
        rows = db.execute(select(records).order_by(
            records.c.created_at.desc()
        ).limit(limit).offset(offset)).mappings().all()
        return {"records": [serialize(r) for r in rows]}

@app.get("/api/sources/sync-runs")
def source_sync_runs(limit: int = Query(default=30, ge=1, le=100)):
    runs = table("sync_runs")
    with SessionLocal() as db:
        rows = db.execute(select(runs).order_by(
            runs.c.started_at.desc()
        ).limit(limit)).mappings().all()
        return {"sync_runs": [serialize(r) for r in rows]}

@app.post("/api/sources/{source_id}/sync")
def sync_source(source_id: str, background_tasks: BackgroundTasks):
    sources = table("data_sources")
    with SessionLocal() as db:
        source = db.execute(select(sources.c.id).where(
            sources.c.id == source_id,
            sources.c.is_active.is_(True),
        )).first()
        if not source:
            raise HTTPException(404, "Active source not found.")

    background_tasks.add_task(collect_source, source_id)
    return {"message": "Source collection queued.", "source_id": source_id}

# ---------------- DASHBOARD SUMMARY ----------------

@app.get("/api/dashboard")
def dashboard(user=Depends(require_user)):
    projects = table("projects")
    damages = table("road_damage")
    deliveries = table("notification_deliveries")

    with SessionLocal() as db:
        project_count = db.execute(select(func.count()).select_from(
            projects
        ).where(
            projects.c.city == "Vadodara",
            
            projects.c.is_demo_data.is_(False),
        )).scalar_one()

        damage_count = db.execute(select(func.count()).select_from(
            damages
        ).where(damages.c.reported_by == user["id"])).scalar_one()

        notification_count = db.execute(select(func.count()).select_from(
            deliveries
        ).where(deliveries.c.user_id == user["id"])).scalar_one()

    return {
        "verified_roadwork_projects": project_count,
        "my_road_damage_reports": damage_count,
        "my_notifications": notification_count,
        "role": "CITIZEN",
    }

@app.get("/api/audit-logs")
def audit_logs(user=Depends(require_user)):
    logs = table("audit_logs")
    with SessionLocal() as db:
        rows = db.execute(select(logs).where(
            logs.c.user_id == user["id"]
        ).order_by(logs.c.timestamp.desc()).limit(100)).mappings().all()
        return {"audit_logs": [serialize(r) for r in rows]}

from contextlib import asynccontextmanager
from scheduler import start_scheduler, stop_scheduler

@app.on_event("startup")
def startup_event():
    DeviceInstallation.__table__.create(bind=engine, checkfirst=True)
    SourceRecordNotification.__table__.create(bind=engine, checkfirst=True)
    start_scheduler()

@app.on_event("shutdown")
def shutdown_event():
    stop_scheduler()

@app.get("/api/sources/vmc/records")
def vmc_source_records(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
):
    records = table("source_records")
    sources = table("data_sources")

    with SessionLocal() as db:
        rows = db.execute(
            select(
                records,
                sources.c.name.label("source_name"),
            )
            .join(sources, sources.c.id == records.c.source_id)
            .where(
                sources.c.organization == "Vadodara Municipal Corporation"
            )
            .order_by(records.c.created_at.desc())
            .limit(limit)
            .offset(offset)
        ).mappings().all()

        return {
            "count": len(rows),
            "records": [serialize(row) for row in rows],
        }
