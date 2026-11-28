# CITY UPDATES — SYSTEM ARCHITECTURE SPECIFICATION

> **"Know What's Coming to Your Roads."**
> Smart Road & Infrastructure Management Platform
> Initial City: Vadodara, Gujarat, India (Expandable to Ahmedabad, Surat, Rajkot)

---

## 1. High-Level Architecture

City Updates is a **map-first civic infrastructure intelligence platform** built to answer:
1. *"What is happening on my city's roads?"*
2. *"Will roadwork affect my route?"*
3. *"How well was the roadwork executed, and how long did the road remain in good condition?"*

Google Maps Platform is **NOT replaced**. City Updates operates as the **infrastructure intelligence layer** above Google Maps:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        CITY UPDATES CLIENTS                            │
│  ┌───────────────────────────────┐  ┌────────────────────────────────┐ │
│  │     Citizen Web / Mobile      │  │ Government & Contractor Portal │ │
│  │ (Map-First, Route Impact, 2D) │  │  (Deadlines, Extensions, QA)   │ │
│  └───────────────┬───────────────┘  └───────────────┬────────────────┘ │
└──────────────────┼──────────────────────────────────┼──────────────────┘
                   │                                  │
                   ▼                                  ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        BACKEND API LAYER                               │
│  FastAPI (Python) REST Engine                                          │
│  - JWT & Role-Based Authorization (CITIZEN, GOVERNMENT, CONTRACTOR)   │
│  - Route Impact Evaluator (PostGIS ST_DWithin / ST_Buffer)            │
│  - Scheduled 2-Day Advance Alert Engine (APScheduler / FCM)            │
│  - 12-Month Quality Inspection Ledger & Immutable Audit Tracker        │
└──────────────────┬──────────────────────────────────┬──────────────────┘
                   │                                  │
                   ▼                                  ▼
┌──────────────────────────────────────┐  ┌──────────────────────────────┐
│       POSTGRESQL + POSTGIS (DB)       │  │    GOOGLE MAPS PLATFORM      │
│  - SRID 4326 PostGIS Geometry        │  │  - Maps JavaScript API (New) │
│  - GIST Spatial Indexes              │  │  - Routes API (Directions)    │
│  - Immutable Deadline History        │  │  - Places API (New)           │
│  - 12-Month Post-Completion Ledger   │  │  - AdvancedMarkerElement      │
└──────────────────────────────────────┘  └──────────────────────────────┘
```

---

## 2. Core Technological Principles

### 2.1 Google Maps Platform Integration
- **AdvancedMarkerElement**: Used for rendering interactive markers for upcoming, active, and completed roadworks.
- **Polyline Overlays**: Visualizes exact road corridor geometries directly over the street grid (e.g. Chakli Circle ───🚧─── Havmor Circle).
- **Routes API**: Serves as the navigation routing engine; City Updates evaluates spatial intersection and displays:
  > **⚠️ Construction on your route** (work type, expected completion, traffic impact, and official gazetted source reference).

### 2.2 Data Integrity & Non-Negotiable Deadline Rules
1. **Never Silently Overwrite Historical Deadlines**:
   - `planned_end_date`: Original gazetted deadline (never changed).
   - `approved_end_date`: Populated ONLY after formal Government review of a contractor extension request.
   - `actual_end_date`: Recorded upon Government completion signoff.
2. **Contractor Authority**:
   - Contractors can NEVER unilaterally modify the official project deadline.
   - 2 Days before deadline: Prompts contractor: *"Will this project be completed on schedule?"* [YES / NO]. If NO, requires formal extension request with justification (Weather, Utility Conflict, Material, etc.).
3. **No Project Cost**: Project budget/costs are deliberately omitted to avoid distraction from infrastructural timelines and safety.
4. **No Inferred Closures**: Road closures are NEVER inferred merely from tender durations; displayed strictly when an official police/collector notification exists.

---

## 3. PostGIS Geospatial Engine

All project geometries use `LINESTRING` and `POINT` in **SRID 4326 (WGS 84)**.
- **Spatial Buffers**:
  - Route Impact: 300 meters buffer around computed route polyline.
  - Citizen Push Notification: 500 meters buffer around project geometry to target nearby residents 2 days prior to commencement.
- **Spatial Index**: `GIST` indexes on `geometry` and `center_point` ensure millisecond spatial query performance across city datasets.
