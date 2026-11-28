/**
 * Core Domain Types for CITY UPDATES Smart Road & Infrastructure Management
 */

export type UserRole = 'CITIZEN' | 'GOVERNMENT' | 'CONTRACTOR' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  department?: string; // e.g. "Vadodara Municipal Corporation (VMC) - Road Projects"
  contractorId?: string; // If contractor role
  createdAt: string;
}

export type ProjectStatus = 'UPCOMING' | 'ONGOING' | 'COMPLETED';

export type TrafficImpact = 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH' | 'POSSIBLE' | 'ROAD_CLOSED';

export type ProjectType = 
  | 'DRAINAGE_SEWER'
  | 'ASPHALT_RESURFACING'
  | 'FLYOVER_BRIDGE'
  | 'WATER_PIPELINE'
  | 'METRO_RAIL'
  | 'ROAD_WIDENING'
  | 'STORM_WATER_NETWORK'
  | 'UNDERPASS_REPAIR'
  | 'ELECTRICAL_DUCT';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface ProjectGeometry {
  type: 'LineString' | 'Point';
  coordinates: LatLng[]; // For linestring road segment
}

export interface Project {
  id: string;
  projectName: string;
  projectType: ProjectType;
  description: string;
  department: string; // e.g., "Vadodara Municipal Corporation (VMC)"
  city: string; // e.g., "Vadodara"
  affectedRoad: string; // e.g., "Chakli Circle to Havmor Circle"
  locationName: string; // e.g., "Old Padra Road, Vadodara"
  centerLocation: LatLng;
  geometry: ProjectGeometry;
  
  // Dates
  startDate: string; // YYYY-MM-DD
  plannedEndDate: string; // Original planned deadline
  approvedEndDate?: string; // Revised deadline if approved by Government
  actualEndDate?: string; // Date verified completed
  
  status: ProjectStatus;
  trafficImpact: TrafficImpact;
  
  // Official Verification & Data Policy
  isVerified: boolean;
  isDemoData: boolean;
  sourceUrl?: string;
  sourceReference: string; // e.g. "VMC/ENG/2026/TR-482 Tender Gazette"
  lastVerifiedAt: string;
  
  // Official closure info (ONLY if officially confirmed)
  isOfficialClosureConfirmed: boolean;
  closureDetails?: string;
  diversionRoute?: string;
  
  // Contractors assigned
  assignedContractorId?: string;
  contractorName?: string;
  
  // Quality & Monitoring
  beforePhotoUrl?: string;
  completionPhotoUrl?: string;
  
  createdAt: string;
  updatedAt: string;
}

export type ExtensionStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface ExtensionRequest {
  id: string;
  projectId: string;
  projectName: string;
  contractorId: string;
  contractorName: string;
  currentDeadline: string;
  proposedDeadline: string;
  reason: 
    | 'WEATHER_MONSOON'
    | 'MATERIAL_SHORTAGE'
    | 'UTILITY_CONFLICT'
    | 'SITE_OBSTRUCTION'
    | 'POLICE_NOC_DELAY'
    | 'DESIGN_REVISION'
    | 'OTHER';
  reasonDetails: string;
  evidenceUrl?: string;
  status: ExtensionStatus;
  requestedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewerRemarks?: string;
}

export interface Contractor {
  id: string;
  name: string;
  companyName: string;
  registrationId: string;
  contactEmail: string;
  contactPhone: string;
  city: string;
  activeProjectsCount: number;
  completedProjectsCount: number;
  averageDelayDays: number;
  ratingScore: number; // 1 to 5 scale
}

export interface ContractorPerformance {
  contractorId: string;
  contractorName: string;
  totalProjects: number;
  completedProjects: number;
  activeProjects: number;
  onTimeProjects: number;
  delayedProjects: number;
  onTimeCompletionRate: number; // percentage (0-100)
  averageDelayDays: number;
  fastestCompletionDays: number | null;
  longestRunningDays: number | null;
  extensionCount: number;
  postCompletionDefectsCount: number;
  roadDamageCasesCount: number;
  reliabilityScore: number; // 1 to 5.0
}

export type InspectionCondition = 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' | 'CRITICAL';

export interface InspectionRecord {
  id: string;
  projectId: string;
  projectName: string;
  inspectionMonth: number; // 0 = Completion, 1..12
  inspectionDate: string;
  photoUrl: string;
  condition: InspectionCondition;
  issueDetected: boolean;
  issueType?: 'POTHOLE' | 'CRACK' | 'WATER_LOGGING' | 'EROSION' | 'SETTLEMENT' | 'NONE';
  remarks: string;
  inspectorName: string;
  location: LatLng;
}

export type DamageSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type DamageStatus = 'REPORTED' | 'INSPECTION_PENDING' | 'REPAIR_SCHEDULED' | 'RESOLVED';

export interface RoadDamage {
  id: string;
  projectId?: string;
  roadName: string;
  location: LatLng;
  damageType: 'POTHOLE' | 'LONGITUDINAL_CRACK' | 'SURFACE_EROSION' | 'MANHOLE_DEPRESSION' | 'WATER_ACCUMULATION';
  severity: DamageSeverity;
  detectedDate: string;
  photoUrl: string;
  status: DamageStatus;
  remarks: string;
  reportedBy: string;
  assignedContractor?: string;
  repairDeadline?: string;
}

export type NotificationType = 
  | 'UPCOMING_START_2_DAYS'
  | 'PROJECT_STARTED'
  | 'COMPLETION_ANNOUNCED'
  | 'REVISED_COMPLETION'
  | 'OFFICIAL_DIVERSION'
  | 'ROAD_DAMAGE_ALERT'
  | 'CONTRACTOR_DEADLINE_CONFIRMATION';

export interface AppNotification {
  id: string;
  userId?: string;
  projectId?: string;
  projectName?: string;
  type: NotificationType;
  title: string;
  message: string;
  sentAt: string;
  isRead: boolean;
  targetArea?: string;
  location?: LatLng;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  action: 
    | 'PROJECT_CREATED'
    | 'PROJECT_UPDATED'
    | 'PROJECT_VERIFIED'
    | 'STATUS_CHANGED'
    | 'EXTENSION_REQUESTED'
    | 'EXTENSION_APPROVED'
    | 'EXTENSION_REJECTED'
    | 'COMPLETION_SUBMITTED'
    | 'COMPLETION_VERIFIED'
    | 'INSPECTION_LOGGED'
    | 'ROAD_DAMAGE_REPORTED'
    | 'ROAD_DAMAGE_UPDATED';
  entityType: 'PROJECT' | 'EXTENSION' | 'INSPECTION' | 'ROAD_DAMAGE' | 'USER';
  entityId: string;
  summary: string;
  oldData?: Record<string, unknown>;
  newData?: Record<string, unknown>;
  timestamp: string;
}

export interface RouteImpact {
  affectedProject: Project;
  impactDistanceMeters: number;
  impactLevel: 'CRITICAL' | 'WARNING' | 'INFORMATIONAL';
  warningMessage: string;
  affectedRoad: string;
}

export interface RoutePlan {
  origin: LatLng;
  originName: string;
  destination: LatLng;
  destinationName: string;
  distanceKm: number;
  durationMinutes: number;
  pathCoordinates: LatLng[];
  impacts: RouteImpact[];
  summary: string;
}
