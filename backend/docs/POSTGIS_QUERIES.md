# CITY UPDATES — POSTGIS SPATIAL QUERIES REFERENCE

> Production-tested geospatial queries for Road Impact Detection, Radius Queries, and 500m Advance Notification Targeting.

---

## 1. Route Impact Intelligence Query

Given an A→B route polyline received from Google Routes API (encoded as WKT or GeoJSON), check all ongoing and upcoming projects within 300 meters:

```sql
-- Checks if any project intersects or is within 300m of a commuter route
SELECT 
    p.id,
    p.project_name,
    p.project_type,
    p.affected_road,
    p.status,
    p.traffic_impact,
    p.planned_end_date,
    p.approved_end_date,
    p.source_reference,
    p.is_official_closure_confirmed,
    p.closure_details,
    p.diversion_route,
    ROUND(ST_Distance(p.geometry::geography, ST_GeomFromText('LINESTRING(73.1632 22.3052, 73.1702 22.3015, 73.1895 22.3112)', 4326)::geography)) AS distance_meters
FROM projects p
WHERE p.city = 'Vadodara'
  AND p.status IN ('ONGOING', 'UPCOMING')
  AND ST_DWithin(
      p.geometry::geography, 
      ST_GeomFromText('LINESTRING(73.1632 22.3052, 73.1702 22.3015, 73.1895 22.3112)', 4326)::geography, 
      300
  )
ORDER BY distance_meters ASC;
```

---

## 2. 2-Day Start Advance Notification Spatial Targeting

When a project start date is 2 days from today (`start_date - CURRENT_DATE = 2`), find all citizen devices located within a 500m spatial buffer:

```sql
SELECT 
    u.id AS user_id,
    u.name,
    u.email,
    p.project_name,
    p.affected_road,
    p.start_date,
    ROUND(ST_Distance(u.last_location::geography, p.geometry::geography)) AS distance_to_work_meters
FROM users u
CROSS JOIN projects p
WHERE p.id = 'proj-vad-002'
  AND (p.start_date - CURRENT_DATE) = 2
  AND ST_DWithin(u.last_location::geography, p.geometry::geography, 500);
```

---

## 3. Road Damage Proximity Query

Find all active potholes, depressions, or cracks within 1.5 km of a citizen's current coordinate (e.g. Chakli Circle):

```sql
SELECT 
    d.id,
    d.damage_type,
    d.road_name,
    d.severity,
    d.status,
    ROUND(ST_Distance(d.location::geography, ST_SetSRID(ST_MakePoint(73.1632, 22.3052), 4326)::geography)) AS distance_meters
FROM road_damage d
WHERE d.status != 'RESOLVED'
  AND ST_DWithin(
      d.location::geography, 
      ST_SetSRID(ST_MakePoint(73.1632, 22.3052), 4326)::geography, 
      1500
  )
ORDER BY distance_meters ASC;
```

---

## 4. Corridor Polyline Length & Bounding Box

```sql
SELECT 
    project_name,
    ROUND(ST_Length(geometry::geography)) AS corridor_length_meters,
    ST_AsGeoJSON(ST_Envelope(geometry)) AS bbox_geojson
FROM projects
WHERE id = 'proj-vad-001';
```
