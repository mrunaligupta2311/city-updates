# CITY UPDATES — REST API SPECIFICATION

> Base URL: `/api/v1`

---

## 1. Authentication & Identity

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/login` | Public | Authenticates via email/password; returns JWT + role |
| GET | `/auth/me` | Authenticated | Returns logged in user profile & permissions |
| POST | `/auth/refresh` | Authenticated | Refreshes access token |

---

## 2. Projects & Civic Infrastructure

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/projects` | Public | Returns all projects for a city (e.g. `city=Vadodara`) |
| GET | `/projects/{id}` | Public | Returns single project details with verified source |
| POST | `/projects` | Government / Admin | Creates and registers a new road project |
| PATCH | `/projects/{id}` | Government / Admin | Updates project details and registers audit record |
| POST | `/projects/{id}/verify` | Government | Verifies project details against gazetted order |
| POST | `/projects/route-impact` | Public | Evaluates route polyline against PostGIS geometries |

---

## 3. Contractor & Deadline Workflows

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/contractors/{id}/projects` | Contractor | Returns assigned projects for contractor |
| POST | `/projects/{id}/deadline-check` | Contractor | Confirms timely 2-day milestone progress |
| POST | `/projects/{id}/extension-request` | Contractor | Submits revised deadline proposal & reason |
| POST | `/projects/{id}/extension-review` | Government | Approves or rejects extension with remarks |
| POST | `/projects/{id}/completion` | Contractor | Submits completion notification & evidence |
| POST | `/projects/{id}/completion/verify` | Government | Verifies physical completion & starts Month 0 |

---

## 4. 12-Month Road Quality Monitoring

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/inspections` | Government | Returns inspection records (filtered by project) |
| POST | `/inspections` | Government | Logs Month 0..12 road quality audit |
| GET | `/road-damage` | Public / Gov | Returns active potholes, cracks, and repairs |
| POST | `/road-damage` | Authenticated | Reports new road damage with location |
| PATCH | `/road-damage/{id}/status` | Government | Updates repair status |

---

## 5. Audit Ledger

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/audit-logs` | Government / Admin | Immutable chronological log of all civic actions |
