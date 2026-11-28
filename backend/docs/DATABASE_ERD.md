# CITY UPDATES — DATABASE SCHEMA & ERD SPECIFICATION

> Authoritative PostgreSQL 16 + PostGIS 3.4 Schema

---

## 1. Entity Relationship Diagram (Textual Representation)

```
[users]
  id (PK)
  name, email, role, phone, department
  last_location (Geometry: Point)
     │
     ├─────────────< (1:N) [notifications] (user_id)
     └─────────────< (1:N) [audit_logs] (user_id)

[contractors]
  id (PK)
  company_name, registration_id, contact_email, rating
     │
     ├─────────────< (1:N) [projects] (assigned_contractor_id)
     └─────────────< (1:N) [extension_requests] (contractor_id)

[projects]
  id (PK)
  project_name, project_type, department, city
  geometry (Geometry: LineString, SRID 4326) [GIST]
  center_point (Geometry: Point, SRID 4326) [GIST]
  start_date, planned_end_date (Immutable Original Deadline)
  approved_end_date, actual_end_date
  status ('UPCOMING', 'ONGOING', 'COMPLETED')
  traffic_impact, is_verified, source_reference, source_url
  is_official_closure_confirmed, closure_details, diversion_route
     │
     ├─────────────< (1:N) [extension_requests] (project_id)
     ├─────────────< (1:N) [inspection_records] (project_id) (Months 0..12)
     └─────────────< (1:N) [road_damage] (project_id)
```

---

## 2. Table Definitions & DDL

```sql
-- Enable PostGIS Extension
CREATE EXTENSION IF NOT EXISTS postgis;

-- 1. Users Table
CREATE TABLE users (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(32),
    role VARCHAR(32) NOT NULL CHECK (role IN ('CITIZEN', 'GOVERNMENT', 'CONTRACTOR', 'ADMIN')),
    department VARCHAR(255),
    contractor_id VARCHAR(64),
    last_location GEOMETRY(Point, 4326),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 2. Contractors Table
CREATE TABLE contractors (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    company_name VARCHAR(255) NOT NULL,
    registration_id VARCHAR(128) UNIQUE NOT NULL,
    contact_email VARCHAR(255) NOT NULL,
    contact_phone VARCHAR(32) NOT NULL,
    city VARCHAR(128) DEFAULT 'Vadodara' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 3. Projects Table
CREATE TABLE projects (
    id VARCHAR(64) PRIMARY KEY,
    project_name VARCHAR(255) NOT NULL,
    project_type VARCHAR(128) NOT NULL,
    description TEXT NOT NULL,
    department VARCHAR(255) NOT NULL,
    city VARCHAR(128) DEFAULT 'Vadodara' NOT NULL,
    affected_road VARCHAR(255) NOT NULL,
    location_name VARCHAR(255) NOT NULL,
    geometry GEOMETRY(LineString, 4326) NOT NULL,
    center_point GEOMETRY(Point, 4326) NOT NULL,
    start_date DATE NOT NULL,
    planned_end_date DATE NOT NULL, -- Original planned deadline
    approved_end_date DATE,        -- Approved extension deadline
    actual_end_date DATE,          -- Physical completion date
    status VARCHAR(32) NOT NULL CHECK (status IN ('UPCOMING', 'ONGOING', 'COMPLETED')),
    traffic_impact VARCHAR(32) NOT NULL CHECK (traffic_impact IN ('NONE', 'LOW', 'MEDIUM', 'HIGH', 'POSSIBLE', 'ROAD_CLOSED')),
    is_verified BOOLEAN DEFAULT FALSE NOT NULL,
    is_demo_data BOOLEAN DEFAULT FALSE NOT NULL,
    source_url VARCHAR(512),
    source_reference VARCHAR(255) NOT NULL,
    last_verified_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    is_official_closure_confirmed BOOLEAN DEFAULT FALSE NOT NULL,
    closure_details TEXT,
    diversion_route TEXT,
    assigned_contractor_id VARCHAR(64) REFERENCES contractors(id),
    before_photo_url VARCHAR(512),
    completion_photo_url VARCHAR(512),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Spatial Indexes
CREATE INDEX idx_projects_geometry_gist ON projects USING GIST (geometry);
CREATE INDEX idx_projects_center_gist ON projects USING GIST (center_point);
CREATE INDEX idx_projects_city_status ON projects (city, status);

-- 4. Extension Requests Table
CREATE TABLE extension_requests (
    id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) REFERENCES projects(id) NOT NULL,
    contractor_id VARCHAR(64) REFERENCES contractors(id) NOT NULL,
    current_deadline DATE NOT NULL,
    proposed_deadline DATE NOT NULL,
    reason VARCHAR(64) NOT NULL,
    reason_details TEXT NOT NULL,
    evidence_url VARCHAR(512),
    status VARCHAR(32) DEFAULT 'PENDING' NOT NULL CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    requested_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    reviewed_by VARCHAR(255),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    reviewer_remarks TEXT
);

-- 5. 12-Month Quality Inspection Records Table
CREATE TABLE inspection_records (
    id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) REFERENCES projects(id) NOT NULL,
    inspection_month INTEGER NOT NULL CHECK (inspection_month BETWEEN 0 AND 12),
    inspection_date DATE NOT NULL,
    photo_url VARCHAR(512) NOT NULL,
    condition VARCHAR(32) NOT NULL,
    issue_detected BOOLEAN DEFAULT FALSE NOT NULL,
    issue_type VARCHAR(64),
    remarks TEXT NOT NULL,
    inspector_name VARCHAR(255) NOT NULL,
    location GEOMETRY(Point, 4326) NOT NULL
);

-- 6. Road Damage Registry Table
CREATE TABLE road_damage (
    id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) REFERENCES projects(id),
    road_name VARCHAR(255) NOT NULL,
    location GEOMETRY(Point, 4326) NOT NULL,
    damage_type VARCHAR(64) NOT NULL,
    severity VARCHAR(32) NOT NULL,
    detected_date DATE NOT NULL,
    photo_url VARCHAR(512) NOT NULL,
    status VARCHAR(32) DEFAULT 'REPORTED' NOT NULL,
    remarks TEXT NOT NULL,
    reported_by VARCHAR(255) NOT NULL,
    assigned_contractor VARCHAR(255),
    repair_deadline DATE
);

CREATE INDEX idx_road_damage_location_gist ON road_damage USING GIST (location);

-- 7. Immutable Audit Logs Table
CREATE TABLE audit_logs (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    user_name VARCHAR(255) NOT NULL,
    user_role VARCHAR(32) NOT NULL,
    action VARCHAR(64) NOT NULL,
    entity_type VARCHAR(32) NOT NULL,
    entity_id VARCHAR(64) NOT NULL,
    summary TEXT NOT NULL,
    old_data JSONB,
    new_data JSONB,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

CREATE INDEX idx_audit_logs_timestamp ON audit_logs (timestamp DESC);
```
