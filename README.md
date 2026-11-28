# CITY UPDATES
## Know What's Coming to Your Roads.

Smart Road & Infrastructure Management Platform
**Initial City:** Vadodara, Gujarat, India (Architecture designed for multi-city expansion)

---

## 🌟 Overview & Product Philosophy

Existing map applications (like Google Maps) are exceptional navigation engines, but they do not answer key civic infrastructure questions:
- *"What is happening on my city's roads before work starts?"*
- *"Will ongoing municipal drainage or bridge repairs affect my daily route?"*
- *"Was the project completed on time, and how long did the road remain in good condition?"*

**City Updates is the civic intelligence layer built above Google Maps.** It bridges citizens, government engineers, and civil contractors into a unified, transparent platform.

---

## 🚀 Key Features

### 1. Public & Citizen Experience (Map-First)
- **Full-Screen Interactive Map**: Centered on Vadodara, Gujarat using React Leaflet and OpenStreetMap tiles (with Nominatim geocoding & OSRM routing; zero API key dependencies; architectural interface ready for Google Maps Platform in future Phase 8).
- **Construction Road Segment Overlays**: High-visibility polyline corridors (e.g. Chakli Circle ───🚧─── Havmor Circle, Akota Bridge, Alkapuri subway).
- **A ➔ B Route Impact Intelligence**: Analyzes whether construction works intersect or lie within 300 meters of a commuter route; displays **⚠️ Construction on your route** warnings with work type, expected completion, traffic impact, and official gazetted references.
- **2-Day Start Advance Alerts**: Automated citizen notifications delivered 48 hours prior to work commencement (`start_date - CURRENT_DATE = 2`).
- **Verified Civic Data Policy**: Clear badges distinguishing VERIFIED OFFICIAL DATA from DEMO DATA; no invented facts; strictly NO project costs added.
- **Mobile Mode**: Instant toggle between responsive full-screen desktop map and mobile app smartphone mockup.

### 2. Government & VMC Administration Console
- **Executive KPI Dashboard**: Total registered projects, active works, upcoming works, completed roads, and overdue projects.
- **Project Registration & GIS Builder**: Geo-polyline builder and metadata manager.
- **Contractor Extension Desk**: Reviews contractor extension proposals; approves or rejects with remarks while strictly **preserving historical deadlines** (`planned_end_date` is never overwritten; `approved_end_date` is populated).
- **Physical Completion Verification**: Signs off on completed roadworks and initializes the 12-Month Road Quality Monitoring ledger.
- **12-Month Road Quality Monitoring**: Tracks road condition from Month 0 (handover) through Month 12, logging condition scores, defect types, photos, and auto-flagging road damage tickets.
- **Road Damage Registry**: Tracks potholes, longitudinal cracks, and depressions.
- **Immutable Audit History**: Complete chronological log of every administrative decision with officer attribution.

### 3. Contractor Portal
- **Assigned Projects Dashboard**: Real-time project countdown, status, and deadlines.
- **2-Day Deadline Verification Protocol**: Mandatory check 48 hours prior to deadline prompting: *"Will this project be completed by the scheduled deadline?"* [YES / NO]. If NO, mandates formal extension proposal with reason (Weather, Utility Conflict, Material Shortage, Site Obstruction).
- **Completion Submission**: Uploads completion proof photos for Government site verification.

---

## 🏗️ Technology Stack

- **Public & Management Web**: Next.js / Vite, React 19, TypeScript, Tailwind CSS, Recharts
- **Maps Foundation**: React Leaflet + OpenStreetMap + Nominatim (MVP active provider), designed with clean interface abstraction for Google Maps Platform integration later in Phase 8
- **Backend API**: Python FastAPI (`backend/main.py`)
- **Database**: PostgreSQL 16 + PostGIS 3.4 (`backend/models.py`, `backend/spatial.py`)
- **Mobile Foundation**: React Native Expo with NativeWind (`mobile/App.tsx`)

---

## 📁 Repository Structure

```
├── /backend            # FastAPI Python backend + PostGIS spatial services
│   ├── main.py
│   ├── models.py
│   ├── spatial.py
│   └── requirements.txt
├── /docs               # Complete technical & architectural documentation
│   ├── ARCHITECTURE.md
│   ├── DATABASE_ERD.md
│   ├── POSTGIS_QUERIES.md
│   ├── API_SPEC.md
│   └── SETUP_GUIDE.md
├── /mobile             # React Native Expo citizen mobile app
│   ├── App.tsx
│   └── package.json
├── /src                # Full-stack Web application (Citizen + Gov + Contractor)
│   ├── components/
│   │   ├── citizen/
│   │   ├── government/
│   │   ├── contractor/
│   │   ├── admin/
│   │   ├── map/
│   │   └── common/
│   ├── context/
│   ├── services/
│   └── types/
└── index.html
```

---

## 🧪 Testing & Verification

1. **Phase 1 (Citizen Route Impact)**:
   - Click "Plan A ➔ B Route" and select preset *"Chakli Circle ➔ Havmor Circle"*.
   - Confirm route polyline renders and triggers the **⚠️ Construction Detected on Route** alert.
   - Click "Test 2-Day Start Alert" in navbar to test advance notification delivery.
2. **Phase 2 (Government & Contractor Workflows)**:
   - Switch role to **Government** ➔ navigate to "Extension Reviews" ➔ approve or reject Chakli Circle extension.
   - Switch role to **Contractor** ➔ click "⚠️ 2-Day Deadline Verification" ➔ test YES/NO workflow.
   - In Government portal ➔ test "12-Month Road Quality" and log a Month 3 inspection audit with photo.
