import {
  Project,
  Contractor,
  ContractorPerformance,
  ExtensionRequest,
  InspectionRecord,
  RoadDamage,
  AppNotification,
  AuditLog,
  User,
} from '../types';

/**
 * SEED DATA FOR VADODARA, GUJARAT, INDIA
 * All development records are explicitly tagged isDemoData: true per Product Guidelines.
 * Real coordinates matching actual Vadodara arterial roads and roundabouts.
 */

export const INITIAL_PROJECTS: Project[] = [
  {
    id: 'proj-vad-001',
    projectName: 'Stormwater Drainage Network Upgrade',
    projectType: 'DRAINAGE_SEWER',
    description: 'Comprehensive installation of precast concrete underground drainage boxes to mitigate seasonal water-logging along Old Padra arterial stretch.',
    department: 'Vadodara Municipal Corporation (VMC) - Drainage Department',
    city: 'Vadodara',
    affectedRoad: 'Chakli Circle to Havmor Circle',
    locationName: 'Old Padra Road, Vadodara',
    centerLocation: { lat: 22.3025, lng: 73.1678 },
    geometry: {
      type: 'LineString',
      coordinates: [
        { lat: 22.3052, lng: 73.1632 }, // Chakli Circle
        { lat: 22.3038, lng: 73.1661 },
        { lat: 22.3015, lng: 73.1702 }, // Near Havmor Circle
      ],
    },
    startDate: '2026-05-17',
    plannedEndDate: '2026-07-10',
    status: 'ONGOING',
    trafficImpact: 'POSSIBLE',
    isVerified: true,
    isDemoData: true,
    sourceUrl: 'https://vmc.gov.in/Tenders/GazetteNotice_2026_05.pdf',
    sourceReference: 'VMC/ENG/DRAIN/2026/TR-482 (Demo Gazetted Record)',
    lastVerifiedAt: '2026-10-05T09:30:00Z',
    isOfficialClosureConfirmed: false,
    closureDetails: undefined,
    diversionRoute: 'Commuters can utilize Race Course Road via Bird Circle as an alternate route during peak hours.',
    assignedContractorId: 'cont-001',
    contractorName: 'Gujarat InfraBuild Pvt Ltd',
    beforePhotoUrl: 'https://images.unsplash.com/photo-1541888946425-d0fbb1861593?auto=format&fit=crop&w=600&q=80',
    completionPhotoUrl: '',
    createdAt: '2026-05-01T10:00:00Z',
    updatedAt: '2026-10-05T09:30:00Z',
  },
  {
    id: 'proj-vad-002',
    projectName: 'Akota-Dandia Bazar Bridge Structural Resurfacing',
    projectType: 'ASPHALT_RESURFACING',
    description: 'Milling of worn bitumen surface and application of high-durability Stone Matrix Asphalt (SMA) with thermoplastic lane markings.',
    department: 'Roads & Buildings Department (R&B), Gujarat State',
    city: 'Vadodara',
    affectedRoad: 'Akota Dandia Bazar Elevated Link Road',
    locationName: 'Akota Bridge corridor',
    centerLocation: { lat: 22.2982, lng: 73.1856 },
    geometry: {
      type: 'LineString',
      coordinates: [
        { lat: 22.2971, lng: 73.1782 }, // Akota end
        { lat: 22.2980, lng: 73.1835 },
        { lat: 22.2995, lng: 73.1925 }, // Dandia Bazar end
      ],
    },
    startDate: '2026-10-09', // Starts in 2 days! Ideal for testing 2-day notifications!
    plannedEndDate: '2026-11-20',
    status: 'UPCOMING',
    trafficImpact: 'MEDIUM',
    isVerified: true,
    isDemoData: true,
    sourceUrl: 'https://rnb.gujarat.gov.in/public-notices/akota-resurfacing',
    sourceReference: 'RNB/VAD/DIV-2/2026/WO-112',
    lastVerifiedAt: '2026-10-06T14:15:00Z',
    isOfficialClosureConfirmed: false,
    closureDetails: undefined,
    diversionRoute: 'Single lane flow operational; heavy transport diverted via Mujmahuda bridge.',
    assignedContractorId: 'cont-002',
    contractorName: 'Baroda Roadways Consortium',
    createdAt: '2026-09-28T08:00:00Z',
    updatedAt: '2026-10-06T14:15:00Z',
  },
  {
    id: 'proj-vad-003',
    projectName: 'Alkapuri Rail Underpass Storm Drainage & Retaining Wall',
    projectType: 'UNDERPASS_REPAIR',
    description: 'Heavy reinforcement of railway underbridge subway, anti-submergence sump installation, and road gradient correction.',
    department: 'Vadodara Municipal Corporation & Western Railway Joint Cell',
    city: 'Vadodara',
    affectedRoad: 'Alkapuri Railway Underpass Corridor',
    locationName: 'Alkapuri, Vadodara',
    centerLocation: { lat: 22.3115, lng: 73.1789 },
    geometry: {
      type: 'LineString',
      coordinates: [
        { lat: 22.3129, lng: 73.1751 }, // RC Dutt Road Junction
        { lat: 22.3115, lng: 73.1789 }, // Underpass Subway
        { lat: 22.3102, lng: 73.1834 }, // Sayajigunj Tower Junction
      ],
    },
    startDate: '2026-08-01',
    plannedEndDate: '2026-10-15',
    approvedEndDate: '2026-10-25', // Approved extension record
    status: 'ONGOING',
    trafficImpact: 'HIGH',
    isVerified: true,
    isDemoData: true,
    sourceUrl: 'https://vmc.gov.in/traffic/notice_alkapuri_subway.html',
    sourceReference: 'VMC-WR-NOTICE-2026-901',
    lastVerifiedAt: '2026-10-04T11:00:00Z',
    isOfficialClosureConfirmed: true,
    closureDetails: 'Official notification issued: Underpass closed for 4-wheelers between 23:00 and 06:00 daily.',
    diversionRoute: 'Vehicles to use Jetalpur Flyover or Shastri Bridge.',
    assignedContractorId: 'cont-001',
    contractorName: 'Gujarat InfraBuild Pvt Ltd',
    createdAt: '2026-07-20T09:00:00Z',
    updatedAt: '2026-10-04T11:00:00Z',
  },
  {
    id: 'proj-vad-004',
    projectName: 'Sayajigunj Overbridge Expansion Joint Replacement',
    projectType: 'FLYOVER_BRIDGE',
    description: 'Replacement of damaged elastomeric expansion joints and resurfacing of approach ramps on the century-link bridge.',
    department: 'Vadodara Municipal Corporation (VMC) - Bridge Cell',
    city: 'Vadodara',
    affectedRoad: 'Sayajigunj Overbridge to Station Circle',
    locationName: 'Sayajigunj, Vadodara',
    centerLocation: { lat: 22.3138, lng: 73.1865 },
    geometry: {
      type: 'LineString',
      coordinates: [
        { lat: 22.3162, lng: 73.1839 },
        { lat: 22.3138, lng: 73.1865 },
        { lat: 22.3112, lng: 73.1895 },
      ],
    },
    startDate: '2026-04-10',
    plannedEndDate: '2026-07-30',
    actualEndDate: '2026-08-04',
    status: 'COMPLETED',
    trafficImpact: 'NONE',
    isVerified: true,
    isDemoData: true,
    sourceUrl: 'https://vmc.gov.in/Projects/Completed/Sayaji_Bridge_Joints.pdf',
    sourceReference: 'VMC/BRIDGE/COMPLETION/2026/089',
    lastVerifiedAt: '2026-08-05T16:00:00Z',
    isOfficialClosureConfirmed: false,
    assignedContractorId: 'cont-003',
    contractorName: 'Narmada Urban Utilities Ltd',
    beforePhotoUrl: 'https://images.unsplash.com/photo-1590486803833-1c5dc8ddd4c8?auto=format&fit=crop&w=600&q=80',
    completionPhotoUrl: 'https://images.unsplash.com/photo-1545459720-aac8509eb02c?auto=format&fit=crop&w=600&q=80',
    createdAt: '2026-04-01T10:00:00Z',
    updatedAt: '2026-08-05T16:00:00Z',
  },
  {
    id: 'proj-vad-005',
    projectName: 'Gotri-Sevasi Canal Road Widening & Median Greening',
    projectType: 'ROAD_WIDENING',
    description: 'Widening of 4-lane carriage way to 6 lanes with dedicated utility trench and rainwater percolation wells.',
    department: 'Vadodara Urban Development Authority (VUDA)',
    city: 'Vadodara',
    affectedRoad: 'Gotri Road towards Sevasi TP-2',
    locationName: 'Gotri, Vadodara',
    centerLocation: { lat: 22.3188, lng: 73.1425 },
    geometry: {
      type: 'LineString',
      coordinates: [
        { lat: 22.3150, lng: 73.1530 },
        { lat: 22.3188, lng: 73.1425 },
        { lat: 22.3240, lng: 73.1310 },
      ],
    },
    startDate: '2026-09-01',
    plannedEndDate: '2026-12-15',
    status: 'ONGOING',
    trafficImpact: 'LOW',
    isVerified: true,
    isDemoData: true,
    sourceUrl: 'https://vuda.gujarat.gov.in/tenders/sevasi-widening-phase2',
    sourceReference: 'VUDA/TECH/R-98/2026',
    lastVerifiedAt: '2026-10-02T10:00:00Z',
    isOfficialClosureConfirmed: false,
    assignedContractorId: 'cont-002',
    contractorName: 'Baroda Roadways Consortium',
    createdAt: '2026-08-20T12:00:00Z',
    updatedAt: '2026-10-02T10:00:00Z',
  },
];

export const INITIAL_CONTRACTORS: Contractor[] = [
  {
    id: 'cont-001',
    name: 'Rajesh P. Patel (Director)',
    companyName: 'Gujarat InfraBuild Pvt Ltd',
    registrationId: 'VMC-CLASS-A-2023-089',
    contactEmail: 'projects@gujinfrabuild.in',
    contactPhone: '+91 98250 14890',
    city: 'Vadodara',
    activeProjectsCount: 2,
    completedProjectsCount: 14,
    averageDelayDays: 6.2,
    ratingScore: 4.6,
  },
  {
    id: 'cont-002',
    name: 'Vikramsinh Jadeja (Managing Partner)',
    companyName: 'Baroda Roadways Consortium',
    registrationId: 'RNB-GUJ-8812-CIVIL',
    contactEmail: 'contact@barodaroadways.com',
    contactPhone: '+91 94260 88211',
    city: 'Vadodara',
    activeProjectsCount: 2,
    completedProjectsCount: 21,
    averageDelayDays: 3.8,
    ratingScore: 4.8,
  },
  {
    id: 'cont-003',
    name: 'Mukeshbhai Dave',
    companyName: 'Narmada Urban Utilities Ltd',
    registrationId: 'VMC-CLASS-B-2024-104',
    contactEmail: 'admin@narmadautilities.org',
    contactPhone: '+91 97129 33410',
    city: 'Vadodara',
    activeProjectsCount: 1,
    completedProjectsCount: 9,
    averageDelayDays: 8.5,
    ratingScore: 4.1,
  },
];

export const INITIAL_EXTENSIONS: ExtensionRequest[] = [
  {
    id: 'ext-001',
    projectId: 'proj-vad-003',
    projectName: 'Alkapuri Rail Underpass Storm Drainage & Retaining Wall',
    contractorId: 'cont-001',
    contractorName: 'Gujarat InfraBuild Pvt Ltd',
    currentDeadline: '2026-10-15',
    proposedDeadline: '2026-10-25',
    reason: 'UTILITY_CONFLICT',
    reasonDetails: 'Unmapped high-tension underground MGVCL power cables detected at 2.4m depth beneath rail culvert. Relocation required by electricity board engineers before retaining wall piling could proceed safely.',
    evidenceUrl: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=600&q=80',
    status: 'APPROVED',
    requestedAt: '2026-10-01T11:20:00Z',
    reviewedBy: 'Executive Engineer VMC (Roads & Bridges)',
    reviewedAt: '2026-10-03T16:00:00Z',
    reviewerRemarks: 'Verified on-site joint inspection report with MGVCL. 10-day extension granted under clause 14.2 of contract.',
  },
  {
    id: 'ext-002',
    projectId: 'proj-vad-001',
    projectName: 'Stormwater Drainage Network Upgrade',
    contractorId: 'cont-001',
    contractorName: 'Gujarat InfraBuild Pvt Ltd',
    currentDeadline: '2026-07-10',
    proposedDeadline: '2026-07-28',
    reason: 'WEATHER_MONSOON',
    reasonDetails: 'Severe pre-monsoon heavy downpour caused waterlogging in the excavation trench along Chakli Circle section, delaying curing of concrete bed by 18 days.',
    status: 'PENDING',
    requestedAt: '2026-10-06T15:40:00Z',
  },
];

export const INITIAL_INSPECTIONS: InspectionRecord[] = [
  {
    id: 'insp-001',
    projectId: 'proj-vad-004',
    projectName: 'Sayajigunj Overbridge Expansion Joint Replacement',
    inspectionMonth: 0, // Baseline handover
    inspectionDate: '2026-08-04',
    photoUrl: 'https://images.unsplash.com/photo-1545459720-aac8509eb02c?auto=format&fit=crop&w=600&q=80',
    condition: 'EXCELLENT',
    issueDetected: false,
    remarks: 'Project completion certified. All 4 elastomeric joints flush with road deck. Anti-skid surface tested.',
    inspectorName: 'S. K. Amin, Dy. Executive Engineer, VMC',
    location: { lat: 22.3138, lng: 73.1865 },
  },
  {
    id: 'insp-002',
    projectId: 'proj-vad-004',
    projectName: 'Sayajigunj Overbridge Expansion Joint Replacement',
    inspectionMonth: 1, // Month 1
    inspectionDate: '2026-09-05',
    photoUrl: 'https://images.unsplash.com/photo-1584463699002-3c224259bdf1?auto=format&fit=crop&w=600&q=80',
    condition: 'EXCELLENT',
    issueDetected: false,
    remarks: '30-day post-handover inspection. No settlement observed. Sealant intact under heavy passenger bus transit.',
    inspectorName: 'S. K. Amin, Dy. Executive Engineer, VMC',
    location: { lat: 22.3138, lng: 73.1865 },
  },
  {
    id: 'insp-003',
    projectId: 'proj-vad-004',
    projectName: 'Sayajigunj Overbridge Expansion Joint Replacement',
    inspectionMonth: 2, // Month 2
    inspectionDate: '2026-10-06',
    photoUrl: 'https://images.unsplash.com/photo-1545459720-aac8509eb02c?auto=format&fit=crop&w=600&q=80',
    condition: 'GOOD',
    issueDetected: false,
    remarks: '60-day review. Minor wear on lane marking paint near eastern ramp. Concrete joint seal sound.',
    inspectorName: 'M. R. Solanki, Asst. Engineer, VMC',
    location: { lat: 22.3138, lng: 73.1865 },
  },
];

export const INITIAL_ROAD_DAMAGES: RoadDamage[] = [
  {
    id: 'dmg-001',
    projectId: 'proj-vad-001',
    roadName: 'Old Padra Road near Chakli Circle lane 2',
    location: { lat: 22.3045, lng: 73.1645 },
    damageType: 'POTHOLE',
    severity: 'MEDIUM',
    detectedDate: '2026-10-04',
    photoUrl: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&w=600&q=80',
    status: 'REPAIR_SCHEDULED',
    remarks: 'Trench edge subsidence approximately 45cm diameter and 6cm depth. Contractor notified to patch as part of roadwork buffer.',
    reportedBy: 'Ward 10 Civic Inspection Van',
    assignedContractor: 'Gujarat InfraBuild Pvt Ltd',
    repairDeadline: '2026-10-10',
  },
  {
    id: 'dmg-002',
    roadName: 'Manisha Circle to Akota approach road',
    location: { lat: 22.2895, lng: 73.1762 },
    damageType: 'LONGITUDINAL_CRACK',
    severity: 'LOW',
    detectedDate: '2026-10-02',
    photoUrl: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=600&q=80',
    status: 'INSPECTION_PENDING',
    remarks: 'Longitudinal thermal fissure extending 4 meters. Sealant application scheduled before monsoon.',
    reportedBy: 'Citizen Pothole Portal Report #882',
  },
];

export const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-001',
    projectId: 'proj-vad-002',
    projectName: 'Akota-Dandia Bazar Bridge Structural Resurfacing',
    type: 'UPCOMING_START_2_DAYS',
    title: '🚧 Roadwork starting in 2 days near Akota Bridge',
    message: 'Roadwork starts on 09 Oct 2026 on Akota Dandia Bazar Elevated Link Road. Expect medium traffic impact. Alternate: Mujmahuda Bridge.',
    sentAt: '2026-10-07T08:00:00Z',
    isRead: false,
    targetArea: 'Akota / Dandia Bazar / Mujmahuda',
    location: { lat: 22.2982, lng: 73.1856 },
  },
  {
    id: 'notif-002',
    projectId: 'proj-vad-003',
    projectName: 'Alkapuri Rail Underpass Storm Drainage & Retaining Wall',
    type: 'OFFICIAL_DIVERSION',
    title: '⚠️ Night Closure: Alkapuri Subway',
    message: 'Official closure: Underpass closed for 4-wheelers between 23:00 and 06:00 daily until 25 Oct 2026. Use Jetalpur Flyover.',
    sentAt: '2026-10-05T12:00:00Z',
    isRead: true,
    targetArea: 'Alkapuri / Sayajigunj',
    location: { lat: 22.3115, lng: 73.1789 },
  },
  {
    id: 'notif-003',
    projectId: 'proj-vad-004',
    projectName: 'Sayajigunj Overbridge Expansion Joint Replacement',
    type: 'COMPLETION_ANNOUNCED',
    title: '✅ Sayajigunj Overbridge Reopened',
    message: 'Expansion joint replacement completed and verified by VMC Bridge Cell. Normal dual-lane traffic restored.',
    sentAt: '2026-08-05T17:00:00Z',
    isRead: true,
    targetArea: 'Sayajigunj / Station Circle',
    location: { lat: 22.3138, lng: 73.1865 },
  },
];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'audit-001',
    userId: 'usr-gov-01',
    userName: 'K. B. Shah (Executive Engineer)',
    userRole: 'GOVERNMENT',
    action: 'EXTENSION_APPROVED',
    entityType: 'EXTENSION',
    entityId: 'ext-001',
    summary: 'Approved 10-day deadline extension for Alkapuri Underpass project due to MGVCL utility conflict.',
    oldData: { deadline: '2026-10-15' },
    newData: { deadline: '2026-10-25', approvedBy: 'usr-gov-01' },
    timestamp: '2026-10-03T16:00:00Z',
  },
  {
    id: 'audit-002',
    userId: 'usr-cont-01',
    userName: 'Rajesh P. Patel',
    userRole: 'CONTRACTOR',
    action: 'EXTENSION_REQUESTED',
    entityType: 'EXTENSION',
    entityId: 'ext-002',
    summary: 'Submitted extension request for Stormwater Drainage Network Upgrade due to monsoon trench flooding.',
    newData: { proposedDeadline: '2026-07-28', reason: 'WEATHER_MONSOON' },
    timestamp: '2026-10-06T15:40:00Z',
  },
  {
    id: 'audit-003',
    userId: 'usr-gov-02',
    userName: 'S. K. Amin (Dy. Executive Engineer)',
    userRole: 'GOVERNMENT',
    action: 'COMPLETION_VERIFIED',
    entityType: 'PROJECT',
    entityId: 'proj-vad-004',
    summary: 'Verified physical completion and quality signoff for Sayajigunj Overbridge expansion joints.',
    newData: { status: 'COMPLETED', actualEndDate: '2026-08-04' },
    timestamp: '2026-08-05T16:00:00Z',
  },
];

export const INITIAL_USERS: User[] = [
  {
    id: 'usr-cit-01',
    name: 'Ananya Sharma',
    email: 'citizen@vadodara.gov.in',
    role: 'CITIZEN',
    phone: '+91 98795 21000',
    createdAt: '2026-01-10T10:00:00Z',
  },
  {
    id: 'usr-gov-01',
    name: 'Kirit B. Shah (Executive Engineer)',
    email: 'gov@vadodara.gov.in',
    role: 'GOVERNMENT',
    department: 'Vadodara Municipal Corporation (VMC) - Engineering Dept',
    phone: '+91 99090 12345',
    createdAt: '2025-06-01T09:00:00Z',
  },
  {
    id: 'usr-cont-01',
    name: 'Rajesh P. Patel (Project Lead)',
    email: 'contractor@gujinfrabuild.in',
    role: 'CONTRACTOR',
    contractorId: 'cont-001',
    phone: '+91 98250 14890',
    createdAt: '2025-08-15T11:00:00Z',
  },
  {
    id: 'usr-adm-01',
    name: 'Dr. Hitesh Trivedi (System Administrator)',
    email: 'admin@vadodara.gov.in',
    role: 'ADMIN',
    department: 'Smart City Development Agency Vadodara',
    phone: '+91 94270 55432',
    createdAt: '2025-01-01T08:00:00Z',
  },
];

/**
 * In-Memory & LocalStorage Persisted Data Store
 * Ensures mutations (add project, approve extension, submit completion, audit log)
 * persist during user interactions while allowing instant resets.
 */
class CityUpdatesDataStore {
  private projects: Project[] = [];
  private contractors: Contractor[] = [];
  private extensions: ExtensionRequest[] = [];
  private inspections: InspectionRecord[] = [];
  private roadDamages: RoadDamage[] = [];
  private notifications: AppNotification[] = [];
  private auditLogs: AuditLog[] = [];
  private currentUser: User = INITIAL_USERS[0];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage() {
    try {
      const savedProjects = localStorage.getItem('cu_projects');
      this.projects = savedProjects ? JSON.parse(savedProjects) : INITIAL_PROJECTS;

      const savedContractors = localStorage.getItem('cu_contractors');
      this.contractors = savedContractors ? JSON.parse(savedContractors) : INITIAL_CONTRACTORS;

      const savedExtensions = localStorage.getItem('cu_extensions');
      this.extensions = savedExtensions ? JSON.parse(savedExtensions) : INITIAL_EXTENSIONS;

      const savedInspections = localStorage.getItem('cu_inspections');
      this.inspections = savedInspections ? JSON.parse(savedInspections) : INITIAL_INSPECTIONS;

      const savedDamages = localStorage.getItem('cu_damages');
      this.roadDamages = savedDamages ? JSON.parse(savedDamages) : INITIAL_ROAD_DAMAGES;

      const savedNotifs = localStorage.getItem('cu_notifications');
      this.notifications = savedNotifs ? JSON.parse(savedNotifs) : INITIAL_NOTIFICATIONS;

      const savedAudits = localStorage.getItem('cu_audits');
      this.auditLogs = savedAudits ? JSON.parse(savedAudits) : INITIAL_AUDIT_LOGS;

      const savedUser = localStorage.getItem('cu_current_user');
      this.currentUser = savedUser ? JSON.parse(savedUser) : INITIAL_USERS[0];
    } catch {
      this.resetToDefaults();
    }
  }

  private saveToStorage() {
    try {
      localStorage.setItem('cu_projects', JSON.stringify(this.projects));
      localStorage.setItem('cu_contractors', JSON.stringify(this.contractors));
      localStorage.setItem('cu_extensions', JSON.stringify(this.extensions));
      localStorage.setItem('cu_inspections', JSON.stringify(this.inspections));
      localStorage.setItem('cu_damages', JSON.stringify(this.roadDamages));
      localStorage.setItem('cu_notifications', JSON.stringify(this.notifications));
      localStorage.setItem('cu_audits', JSON.stringify(this.auditLogs));
      localStorage.setItem('cu_current_user', JSON.stringify(this.currentUser));
    } catch (e) {
      console.warn('LocalStorage save failed:', e);
    }
  }

  public resetToDefaults() {
    this.projects = [...INITIAL_PROJECTS];
    this.contractors = [...INITIAL_CONTRACTORS];
    this.extensions = [...INITIAL_EXTENSIONS];
    this.inspections = [...INITIAL_INSPECTIONS];
    this.roadDamages = [...INITIAL_ROAD_DAMAGES];
    this.notifications = [...INITIAL_NOTIFICATIONS];
    this.auditLogs = [...INITIAL_AUDIT_LOGS];
    this.currentUser = INITIAL_USERS[0];
    this.saveToStorage();
  }

  // User & Authentication
  public getCurrentUser(): User {
    return this.currentUser;
  }

  public switchUserRole(role: User['role']): User {
    const found = INITIAL_USERS.find((u) => u.role === role) || INITIAL_USERS[0];
    this.currentUser = found;
    this.saveToStorage();
    return this.currentUser;
  }

  // Projects
  public getProjects(): Project[] {
    return [...this.projects];
  }

  public getProjectById(id: string): Project | undefined {
    return this.projects.find((p) => p.id === id);
  }

  public createProject(projectData: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>): Project {
    const newProject: Project = {
      ...projectData,
      id: `proj-vad-${Date.now().toString(36)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.projects.unshift(newProject);

    // Audit log
    this.addAuditLog({
      action: 'PROJECT_CREATED',
      entityType: 'PROJECT',
      entityId: newProject.id,
      summary: `Created project "${newProject.projectName}" on ${newProject.affectedRoad}`,
      newData: { ...newProject },
    });

    this.saveToStorage();
    return newProject;
  }

  public updateProject(id: string, updates: Partial<Project>): Project {
    const index = this.projects.findIndex((p) => p.id === id);
    if (index === -1) throw new Error(`Project ${id} not found`);

    const oldProject = { ...this.projects[index] };
    const updatedProject: Project = {
      ...oldProject,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.projects[index] = updatedProject;

    // Audit log
    this.addAuditLog({
      action: 'PROJECT_UPDATED',
      entityType: 'PROJECT',
      entityId: id,
      summary: `Updated project "${updatedProject.projectName}" details`,
      oldData: oldProject as unknown as Record<string, unknown>,
      newData: updates as unknown as Record<string, unknown>,
    });

    this.saveToStorage();
    return updatedProject;
  }

  // Verification & Status transitions
  public verifyProject(id: string): Project {
    const project = this.getProjectById(id);
    if (!project) throw new Error('Project not found');

    const updated = this.updateProject(id, {
      isVerified: true,
      lastVerifiedAt: new Date().toISOString(),
    });

    this.addAuditLog({
      action: 'PROJECT_VERIFIED',
      entityType: 'PROJECT',
      entityId: id,
      summary: `Officially verified project information for "${project.projectName}"`,
    });

    return updated;
  }

  // Extensions Workflow
  public getExtensions(): ExtensionRequest[] {
    return [...this.extensions];
  }

  public requestExtension(data: {
    projectId: string;
    proposedDeadline: string;
    reason: ExtensionRequest['reason'];
    reasonDetails: string;
    evidenceUrl?: string;
  }): ExtensionRequest {
    const project = this.getProjectById(data.projectId);
    if (!project) throw new Error('Project not found');

    const user = this.currentUser;
    const currentDeadline = project.approvedEndDate || project.plannedEndDate;

    const request: ExtensionRequest = {
      id: `ext-${Date.now().toString(36)}`,
      projectId: project.id,
      projectName: project.projectName,
      contractorId: project.assignedContractorId || user.contractorId || 'cont-001',
      contractorName: project.contractorName || user.name,
      currentDeadline,
      proposedDeadline: data.proposedDeadline,
      reason: data.reason,
      reasonDetails: data.reasonDetails,
      evidenceUrl: data.evidenceUrl,
      status: 'PENDING',
      requestedAt: new Date().toISOString(),
    };

    this.extensions.unshift(request);

    this.addAuditLog({
      action: 'EXTENSION_REQUESTED',
      entityType: 'EXTENSION',
      entityId: request.id,
      summary: `Contractor submitted extension request for "${project.projectName}" to ${data.proposedDeadline}. Reason: ${data.reason}`,
      newData: { ...request } as unknown as Record<string, unknown>,
    });

    this.saveToStorage();
    return request;
  }

  public reviewExtension(extensionId: string, approved: boolean, remarks: string): ExtensionRequest {
    const ext = this.extensions.find((e) => e.id === extensionId);
    if (!ext) throw new Error('Extension request not found');

    ext.status = approved ? 'APPROVED' : 'REJECTED';
    ext.reviewedBy = this.currentUser.name;
    ext.reviewedAt = new Date().toISOString();
    ext.reviewerRemarks = remarks;

    const project = this.getProjectById(ext.projectId);
    if (project && approved) {
      // Historical deadline integrity: store approvedEndDate without overwriting plannedEndDate
      this.updateProject(project.id, {
        approvedEndDate: ext.proposedDeadline,
      });

      // Send citizen notification about revised completion
      this.addNotification({
        projectId: project.id,
        projectName: project.projectName,
        type: 'REVISED_COMPLETION',
        title: `🗓️ Revised Schedule: ${project.projectName}`,
        message: `Government approved revised target date of ${ext.proposedDeadline} for roadwork on ${project.affectedRoad}. Reason: ${ext.reason.replace(/_/g, ' ')}.`,
        targetArea: project.locationName,
        location: project.centerLocation,
      });
    }

    this.addAuditLog({
      action: approved ? 'EXTENSION_APPROVED' : 'EXTENSION_REJECTED',
      entityType: 'EXTENSION',
      entityId: extensionId,
      summary: `${approved ? 'Approved' : 'Rejected'} extension request for "${ext.projectName}". Remarks: ${remarks}`,
      newData: { status: ext.status, reviewerRemarks: remarks },
    });

    this.saveToStorage();
    return ext;
  }

  // Completion Workflow
  public submitCompletion(projectId: string, photoUrl: string): Project {
    const project = this.getProjectById(projectId);
    if (!project) throw new Error('Project not found');

    const updated = this.updateProject(projectId, {
      completionPhotoUrl: photoUrl,
    });

    this.addAuditLog({
      action: 'COMPLETION_SUBMITTED',
      entityType: 'PROJECT',
      entityId: projectId,
      summary: `Contractor submitted completion certificate & photo for "${project.projectName}"`,
    });

    return updated;
  }

  public verifyCompletion(projectId: string): Project {
    const project = this.getProjectById(projectId);
    if (!project) throw new Error('Project not found');

    const actualDate = new Date().toISOString().split('T')[0];
    const updated = this.updateProject(projectId, {
      status: 'COMPLETED',
      actualEndDate: actualDate,
      trafficImpact: 'NONE',
      isOfficialClosureConfirmed: false,
    });

    // Create Month-0 Baseline inspection record
    this.addInspection({
      projectId: project.id,
      projectName: project.projectName,
      inspectionMonth: 0,
      inspectionDate: actualDate,
      photoUrl: project.completionPhotoUrl || 'https://images.unsplash.com/photo-1545459720-aac8509eb02c?auto=format&fit=crop&w=600&q=80',
      condition: 'EXCELLENT',
      issueDetected: false,
      remarks: 'Official Government Handover Inspection: verified completed according to IRC specifications.',
      inspectorName: this.currentUser.name,
      location: project.centerLocation,
    });

    // Notify citizens
    this.addNotification({
      projectId: project.id,
      projectName: project.projectName,
      type: 'COMPLETION_ANNOUNCED',
      title: `✅ Roadwork Completed: ${project.projectName}`,
      message: `Work completed and verified by Government on ${project.affectedRoad}. Full lane capacity restored.`,
      targetArea: project.locationName,
      location: project.centerLocation,
    });

    this.addAuditLog({
      action: 'COMPLETION_VERIFIED',
      entityType: 'PROJECT',
      entityId: projectId,
      summary: `Government verified and closed project "${project.projectName}". Actual completion date: ${actualDate}`,
    });

    return updated;
  }

  // Inspections (12-Month Quality Monitoring)
  public getInspections(projectId?: string): InspectionRecord[] {
    if (projectId) {
      return this.inspections.filter((i) => i.projectId === projectId);
    }
    return [...this.inspections];
  }

  public addInspection(record: Omit<InspectionRecord, 'id'>): InspectionRecord {
    const newRecord: InspectionRecord = {
      ...record,
      id: `insp-${Date.now().toString(36)}`,
    };

    this.inspections.unshift(newRecord);

    // If an issue was detected, automatically log a Road Damage record!
    if (newRecord.issueDetected && newRecord.issueType) {
      this.addRoadDamage({
        projectId: newRecord.projectId,
        roadName: `${newRecord.projectName} corridor`,
        location: newRecord.location,
        damageType: newRecord.issueType === 'POTHOLE' ? 'POTHOLE' : 'LONGITUDINAL_CRACK',
        severity: 'MEDIUM',
        detectedDate: newRecord.inspectionDate,
        photoUrl: newRecord.photoUrl,
        status: 'INSPECTION_PENDING',
        remarks: `Auto-created from Month ${newRecord.inspectionMonth} inspection: ${newRecord.remarks}`,
        reportedBy: `Government Inspector: ${newRecord.inspectorName}`,
      });
    }

    this.addAuditLog({
      action: 'INSPECTION_LOGGED',
      entityType: 'INSPECTION',
      entityId: newRecord.id,
      summary: `Logged Month ${newRecord.inspectionMonth} road quality inspection for "${newRecord.projectName}". Condition: ${newRecord.condition}`,
    });

    this.saveToStorage();
    return newRecord;
  }

  // Road Damages
  public getRoadDamages(): RoadDamage[] {
    return [...this.roadDamages];
  }

  public addRoadDamage(damage: Omit<RoadDamage, 'id'>): RoadDamage {
    const newDmg: RoadDamage = {
      ...damage,
      id: `dmg-${Date.now().toString(36)}`,
    };

    this.roadDamages.unshift(newDmg);

    this.addAuditLog({
      action: 'ROAD_DAMAGE_REPORTED',
      entityType: 'ROAD_DAMAGE',
      entityId: newDmg.id,
      summary: `Reported road damage (${newDmg.damageType}) on ${newDmg.roadName}`,
    });

    this.saveToStorage();
    return newDmg;
  }

  public updateRoadDamageStatus(id: string, status: RoadDamage['status'], remarks?: string): RoadDamage {
    const index = this.roadDamages.findIndex((d) => d.id === id);
    if (index === -1) throw new Error('Damage record not found');

    this.roadDamages[index].status = status;
    if (remarks) this.roadDamages[index].remarks += ` | Update: ${remarks}`;

    this.addAuditLog({
      action: 'ROAD_DAMAGE_UPDATED',
      entityType: 'ROAD_DAMAGE',
      entityId: id,
      summary: `Updated damage record status to ${status}`,
    });

    this.saveToStorage();
    return this.roadDamages[index];
  }

  // Notifications
  public getNotifications(): AppNotification[] {
    return [...this.notifications];
  }

  public addNotification(notif: Omit<AppNotification, 'id' | 'sentAt' | 'isRead'>): AppNotification {
    const newNotif: AppNotification = {
      ...notif,
      id: `notif-${Date.now().toString(36)}`,
      sentAt: new Date().toISOString(),
      isRead: false,
    };
    this.notifications.unshift(newNotif);
    this.saveToStorage();
    return newNotif;
  }

  public markNotificationAsRead(id: string) {
    const notif = this.notifications.find((n) => n.id === id);
    if (notif) {
      notif.isRead = true;
      this.saveToStorage();
    }
  }

  public markAllNotificationsAsRead() {
    this.notifications.forEach((n) => (n.isRead = true));
    this.saveToStorage();
  }

  // Contractors & Directory
  public getContractors(): Contractor[] {
    return [...this.contractors];
  }

  public getContractorPerformance(contractorId: string): ContractorPerformance {
    const contractor = this.contractors.find((c) => c.id === contractorId) || this.contractors[0];
    const assignedProjects = this.projects.filter((p) => p.assignedContractorId === contractorId);
    
    const completedProjects = assignedProjects.filter((p) => p.status === 'COMPLETED');
    const activeProjects = assignedProjects.filter((p) => p.status === 'ONGOING' || p.status === 'UPCOMING');
    
    let onTimeCount = 0;
    let delayedCount = 0;
    let totalDelayDays = 0;
    let fastestDays: number | null = null;
    let longestDays: number | null = null;

    completedProjects.forEach((p) => {
      if (p.actualEndDate) {
        const planned = new Date(p.plannedEndDate).getTime();
        const actual = new Date(p.actualEndDate).getTime();
        const start = new Date(p.startDate).getTime();
        const durationDays = Math.max(1, Math.round((actual - start) / (1000 * 60 * 60 * 24)));

        if (fastestDays === null || durationDays < fastestDays) fastestDays = durationDays;
        if (longestDays === null || durationDays > longestDays) longestDays = durationDays;

        if (actual <= planned) {
          onTimeCount++;
        } else {
          delayedCount++;
          const delay = Math.round((actual - planned) / (1000 * 60 * 60 * 24));
          totalDelayDays += delay;
        }
      }
    });

    const today = new Date().getTime();
    activeProjects.forEach((p) => {
      const planned = new Date(p.plannedEndDate).getTime();
      if (today > planned) {
        delayedCount++;
        const currentDelay = Math.round((today - planned) / (1000 * 60 * 60 * 24));
        totalDelayDays += currentDelay;
      } else {
        onTimeCount++;
      }
    });

    const totalCalculated = onTimeCount + delayedCount;
    const onTimeRate = totalCalculated > 0 ? Math.round((onTimeCount / totalCalculated) * 100) : 100;
    const avgDelay = delayedCount > 0 ? Math.round((totalDelayDays / delayedCount) * 10) / 10 : 0;

    const extensionCount = this.extensions.filter((e) => e.contractorId === contractorId).length;
    
    const defects = this.inspections.filter(
      (insp) => assignedProjects.some((p) => p.id === insp.projectId) && insp.issueDetected
    ).length;

    const damages = this.roadDamages.filter(
      (dmg) => assignedProjects.some((p) => p.id === dmg.projectId) || dmg.assignedContractor === contractor.companyName
    ).length;

    const scoreBase = (onTimeRate / 100) * 4.0 + 1.0;
    const penalty = defects * 0.2 + damages * 0.1;
    const reliabilityScore = Math.max(1.0, Math.min(5.0, Math.round((scoreBase - penalty) * 10) / 10));

    return {
      contractorId: contractor.id,
      contractorName: contractor.companyName,
      totalProjects: assignedProjects.length,
      completedProjects: completedProjects.length,
      activeProjects: activeProjects.length,
      onTimeProjects: onTimeCount,
      delayedProjects: delayedCount,
      onTimeCompletionRate: onTimeRate,
      averageDelayDays: avgDelay,
      fastestCompletionDays: fastestDays,
      longestRunningDays: longestDays,
      extensionCount,
      postCompletionDefectsCount: defects,
      roadDamageCasesCount: damages,
      reliabilityScore,
    };
  }

  // Audit Logs
  public getAuditLogs(): AuditLog[] {
    return [...this.auditLogs];
  }

  private addAuditLog(entry: {
    action: AuditLog['action'];
    entityType: AuditLog['entityType'];
    entityId: string;
    summary: string;
    oldData?: Record<string, unknown>;
    newData?: Record<string, unknown>;
  }) {
    const user = this.currentUser;
    const log: AuditLog = {
      id: `audit-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      summary: entry.summary,
      oldData: entry.oldData,
      newData: entry.newData,
      timestamp: new Date().toISOString(),
    };
    this.auditLogs.unshift(log);
  }
}

export const apiStore = new CityUpdatesDataStore();
