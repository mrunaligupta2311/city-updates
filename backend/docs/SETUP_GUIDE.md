# CITY UPDATES — SETUP, TESTING & DEPLOYMENT GUIDE

---

## 1. Environment Configuration

Copy `.env.example` to `.env`:

```bash
# Active Map Provider: React Leaflet + OpenStreetMap + Nominatim (Zero credentials required)
APP_URL="http://localhost:3000"

# Optional Production Services:
# DATABASE_URL="postgresql://user:password@localhost:5432/city_updates"
# JWT_SECRET="your-super-secret-jwt-key"
```

---

## 2. Development Setup

### Web & Citizen Applet (Vite + React + Tailwind CSS)
```bash
npm install
npm run dev
```
Runs at `http://localhost:3000`.

### Backend API (FastAPI + Python)
```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
Swagger UI available at `http://localhost:8000/docs`.

---

## 3. Seed / Demo Data Policy

1. All development records are tagged with `is_demo_data: true`.
2. Initial dataset is focused on **Vadodara, Gujarat, India** across key arterial junctions:
   - Chakli Circle to Havmor Circle (Stormwater drainage upgrade)
   - Akota-Dandia Bazar Bridge (Asphalt resurfacing)
   - Alkapuri Rail Underpass (Night restriction drainage repair)
   - Sayajigunj Overbridge (Completed expansion joint rehabilitation)
   - Gotri-Sevasi Canal Road (Road widening)
3. To reset data at any time, click **"Reset Seeds"** in the top navigation role switcher dropdown.

---

## 4. Phase 1 Definition of Done Verification

To verify Phase 1:
1. Open City Updates ➔ observe Vadodara map centered on Old Padra Road & Akota.
2. Click **"Locate Me"** (crosshair icon) ➔ GPS centered on Vadodara.
3. Open **"Route Planning"** ➔ click preset: **"Chakli Circle ➔ Havmor Circle"**.
4. Observe route line rendered directly over road grid.
5. Notice **"⚠️ Construction Detected on Route"** warning with full details (Stormwater Drainage Network Upgrade, planned completion, traffic impact).
6. Click project marker or warning card ➔ Slide-over drawer opens showing gazetted reference document (`VMC/ENG/DRAIN/2026/TR-482`) and verification badge.
7. Click **"Test 2-Day Start Alert"** in top navbar ➔ Receive live advance alert banner on Akota Bridge resurfacing commencing in 48 hours!

---

## 5. Phase 2 Definition of Done Verification

To verify Phase 2:
1. Switch role to **"Government / VMC Officer"** via the top right role switcher.
2. View executive dashboard KPIs (Ongoing, Upcoming, Completed, Delayed).
3. Switch to **"Extension Reviews"** tab ➔ Review pending contractor extension request for Chakli Circle.
4. Click **"Decide / Review"** ➔ enter remarks and click **"Approve Extension"**.
5. Observe deadline updated in approvedEndDate; original plannedEndDate preserved in audit logs.
6. Switch role to **"Contractor"** ➔ view assigned projects with days remaining countdown.
7. Click **"⚠️ 2-Day Deadline Verification"** ➔ test YES (timely progress) or NO (extension proposal form).
8. Verify **"12-Month Road Quality"** tab ➔ view Months 0..2 post-completion audit photos and log Month 3 audit!
