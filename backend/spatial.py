"""
CITY UPDATES - PostGIS Geospatial Services
Spatial queries implementing ST_DWithin, ST_Buffer, and ST_Intersects
"""

from typing import List, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import text


def query_projects_within_radius(
    db: Session,
    lat: number_float := 22.3072,
    lng: number_float := 73.1812,
    radius_meters: int = 1000,
    city: str = "Vadodara",
) -> List[Dict[str, Any]]:
    """
    Finds roadwork projects within X meters of a coordinate.
    Uses PostGIS ST_DWithin on SRID 4326 geometry cast to geography for metric distance.
    """
    sql = text("""
        SELECT 
            id, project_name, project_type, affected_road, status, traffic_impact,
            ST_AsGeoJSON(geometry) as geojson,
            ROUND(ST_Distance(geometry::geography, ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography)) as distance_meters
        FROM projects
        WHERE city = :city
          AND ST_DWithin(geometry::geography, ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography, :radius)
        ORDER BY distance_meters ASC;
    """)

    result = db.execute(sql, {"lng": lng, "lat": lat, "radius": radius_meters, "city": city})
    return [dict(row._mapping) for row in result]


def query_route_impacts(
    db: Session,
    route_linestring_wkt: str,
    buffer_meters: int = 300,
    city: str = "Vadodara",
) -> List[Dict[str, Any]]:
    """
    Checks if active or upcoming construction projects intersect or lie within
    the buffer zone of a commuter route polyline.
    Emulates: ST_DWithin(projects.geometry::geography, ST_GeomFromText(:route, 4326)::geography, :buffer)
    """
    sql = text("""
        SELECT 
            p.id, p.project_name, p.project_type, p.affected_road, p.status, 
            p.traffic_impact, p.planned_end_date, p.approved_end_date, p.source_reference,
            p.is_official_closure_confirmed, p.closure_details, p.diversion_route,
            ROUND(ST_Distance(p.geometry::geography, ST_GeomFromText(:route_wkt, 4326)::geography)) as impact_distance_meters
        FROM projects p
        WHERE p.city = :city
          AND p.status IN ('ONGOING', 'UPCOMING')
          AND ST_DWithin(p.geometry::geography, ST_GeomFromText(:route_wkt, 4326)::geography, :buffer)
        ORDER BY impact_distance_meters ASC;
    """)

    result = db.execute(sql, {"route_wkt": route_linestring_wkt, "buffer": buffer_meters, "city": city})
    return [dict(row._mapping) for row in result]


def query_nearby_citizens_for_notification(
    db: Session,
    project_id: str,
    buffer_meters: int = 500,
) -> List[str]:
    """
    Targeting query: Given a project starting in 2 days, finds registered citizens
    whose saved/last known location falls within the 500m PostGIS buffer.
    """
    sql = text("""
        SELECT u.id as user_id, u.email, d.fcm_token
        FROM users u
        JOIN user_devices d ON u.id = d.user_id
        JOIN projects p ON p.id = :project_id
        WHERE ST_DWithin(u.last_location::geography, p.geometry::geography, :buffer);
    """)
    result = db.execute(sql, {"project_id": project_id, "buffer": buffer_meters})
    return [row.fcm_token for row in result if row.fcm_token]
