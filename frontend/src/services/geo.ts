import { LatLng, Project, RouteImpact } from '../types';

/**
 * Geospatial computations for City Updates
 * Emulates PostGIS ST_Distance, ST_DWithin, and ST_Buffer operations
 */

const EARTH_RADIUS_METERS = 6371000;

/**
 * Calculates distance in meters between two points using the Haversine formula
 */
export function getHaversineDistanceMeters(p1: LatLng, p2: LatLng): number {
  const dLat = ((p2.lat - p1.lat) * Math.PI) / 180;
  const dLng = ((p2.lng - p1.lng) * Math.PI) / 180;
  const lat1 = (p1.lat * Math.PI) / 180;
  const lat2 = (p2.lat * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLng / 2) * Math.sin(dLng / 2) * Math.cos(lat1) * Math.cos(lat2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_METERS * c;
}

/**
 * Computes minimum distance in meters between a point and a line segment [a, b]
 */
export function getDistanceToSegmentMeters(point: LatLng, a: LatLng, b: LatLng): number {
  const dAB = getHaversineDistanceMeters(a, b);
  if (dAB === 0) return getHaversineDistanceMeters(point, a);

  // Vector projection
  const dAP = getHaversineDistanceMeters(point, a);
  const dBP = getHaversineDistanceMeters(point, b);

  // If projection falls outside segment, distance is min distance to endpoints
  const cosA = (dAB * dAB + dAP * dAP - dBP * dBP) / (2 * dAB * dAP);
  if (cosA < 0) return dAP;

  const cosB = (dAB * dAB + dBP * dBP - dAP * dAP) / (2 * dAB * dBP);
  if (cosB < 0) return dBP;

  // Perpendicular distance
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  return dAP * sinA;
}

/**
 * Checks minimum distance between a project's geometry (LineString or Point)
 * and an arbitrary coordinate
 */
export function getDistanceToProjectMeters(point: LatLng, project: Project): number {
  const coords = project.geometry.coordinates;
  if (!coords || coords.length === 0) {
    return getHaversineDistanceMeters(point, project.centerLocation);
  }

  if (coords.length === 1) {
    return getHaversineDistanceMeters(point, coords[0]);
  }

  let minDistance = Infinity;
  for (let i = 0; i < coords.length - 1; i++) {
    const dist = getDistanceToSegmentMeters(point, coords[i], coords[i + 1]);
    if (dist < minDistance) {
      minDistance = dist;
    }
  }

  return minDistance;
}

/**
 * Evaluates whether a route polyline intersects or is within buffer distance
 * of active construction projects. Emulates PostGIS ST_DWithin(route_geom, project_geom, 250)
 */
export function analyzeRouteImpact(
  routeCoordinates: LatLng[],
  projects: Project[],
  bufferDistanceMeters: number = 300
): RouteImpact[] {
  const impacts: RouteImpact[] = [];

  // Filter only active or upcoming projects
  const activeProjects = projects.filter(
    (p) => p.status === 'ONGOING' || p.status === 'UPCOMING'
  );

  for (const project of activeProjects) {
    let closestDistance = Infinity;

    // Sample along the route coordinates
    for (const routePoint of routeCoordinates) {
      const dist = getDistanceToProjectMeters(routePoint, project);
      if (dist < closestDistance) {
        closestDistance = dist;
      }
      if (closestDistance < 30) {
        // Direct intersection or on-top
        break;
      }
    }

    if (closestDistance <= bufferDistanceMeters) {
      let impactLevel: 'CRITICAL' | 'WARNING' | 'INFORMATIONAL' = 'INFORMATIONAL';
      let warningMessage = `Roadwork (${project.projectType.replace(/_/g, ' ')}) planned near route.`;

      if (project.isOfficialClosureConfirmed || project.trafficImpact === 'ROAD_CLOSED') {
        impactLevel = 'CRITICAL';
        warningMessage = `CRITICAL: Road is officially closed on ${project.affectedRoad}. Diversion recommended.`;
      } else if (project.trafficImpact === 'HIGH' || closestDistance < 80) {
        impactLevel = 'CRITICAL';
        warningMessage = `Heavy traffic congestion expected on ${project.affectedRoad} due to ongoing works.`;
      } else if (project.trafficImpact === 'MEDIUM' || project.trafficImpact === 'POSSIBLE') {
        impactLevel = 'WARNING';
        warningMessage = `Possible delays on ${project.affectedRoad} (${project.projectType.replace(/_/g, ' ')}).`;
      }

      impacts.push({
        affectedProject: project,
        impactDistanceMeters: Math.round(closestDistance),
        impactLevel,
        warningMessage,
        affectedRoad: project.affectedRoad,
      });
    }
  }

  // Sort critical first
  return impacts.sort((a, b) => {
    const order = { CRITICAL: 0, WARNING: 1, INFORMATIONAL: 2 };
    return order[a.impactLevel] - order[b.impactLevel];
  });
}

/**
 * Computes bounding box for an array of coordinates for auto-fit map view
 */
export function getBoundsForCoordinates(coords: LatLng[]): {
  north: number;
  south: number;
  east: number;
  west: number;
} {
  if (coords.length === 0) {
    return { north: 22.35, south: 22.25, east: 73.25, west: 73.12 };
  }

  let north = -Infinity;
  let south = Infinity;
  let east = -Infinity;
  let west = Infinity;

  for (const p of coords) {
    if (p.lat > north) north = p.lat;
    if (p.lat < south) south = p.lat;
    if (p.lng > east) east = p.lng;
    if (p.lng < west) west = p.lng;
  }

  return { north, south, east, west };
}
