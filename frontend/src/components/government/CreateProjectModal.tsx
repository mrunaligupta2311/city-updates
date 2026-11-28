import React, { useState } from 'react';
import { Project, ProjectType, TrafficImpact, Contractor } from '../../types';
import { apiStore } from '../../services/api';
import { X, Plus, MapPin, Building, Calendar, FileText, HardHat } from 'lucide-react';

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  contractors: Contractor[];
  onProjectCreated: (project: Project) => void;
}

export const CreateProjectModal: React.FC<CreateProjectModalProps> = ({
  isOpen,
  onClose,
  contractors,
  onProjectCreated,
}) => {
  const [projectName, setProjectName] = useState('');
  const [projectType, setProjectType] = useState<ProjectType>('ASPHALT_RESURFACING');
  const [description, setDescription] = useState('');
  const [department, setDepartment] = useState('Vadodara Municipal Corporation (VMC)');
  const [affectedRoad, setAffectedRoad] = useState('');
  const [locationName, setLocationName] = useState('Vadodara Central');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [plannedEndDate, setPlannedEndDate] = useState('');
  const [trafficImpact, setTrafficImpact] = useState<TrafficImpact>('POSSIBLE');
  const [sourceReference, setSourceReference] = useState('VMC/ENG/2026/TR-');
  const [sourceUrl, setSourceUrl] = useState('');
  const [isOfficialClosureConfirmed, setIsOfficialClosureConfirmed] = useState(false);
  const [closureDetails, setClosureDetails] = useState('');
  const [diversionRoute, setDiversionRoute] = useState('');
  const [contractorId, setContractorId] = useState(contractors[0]?.id || '');

  // Preset Vadodara coordinates generator
  const [selectedCoordPreset, setSelectedCoordPreset] = useState('ALKAPURI');

  if (!isOpen) return null;

  const coordPresets: Record<string, { center: { lat: number; lng: number }; coords: { lat: number; lng: number }[] }> = {
    ALKAPURI: {
      center: { lat: 22.3115, lng: 73.1789 },
      coords: [
        { lat: 22.3129, lng: 73.1751 },
        { lat: 22.3115, lng: 73.1789 },
        { lat: 22.3102, lng: 73.1834 },
      ],
    },
    AKOTA: {
      center: { lat: 22.2982, lng: 73.1856 },
      coords: [
        { lat: 22.2971, lng: 73.1782 },
        { lat: 22.2980, lng: 73.1835 },
        { lat: 22.2995, lng: 73.1925 },
      ],
    },
    OLD_PADRA: {
      center: { lat: 22.3025, lng: 73.1678 },
      coords: [
        { lat: 22.3052, lng: 73.1632 },
        { lat: 22.3038, lng: 73.1661 },
        { lat: 22.3015, lng: 73.1702 },
      ],
    },
    GOTRI: {
      center: { lat: 22.3188, lng: 73.1425 },
      coords: [
        { lat: 22.3150, lng: 73.1530 },
        { lat: 22.3188, lng: 73.1425 },
        { lat: 22.3240, lng: 73.1310 },
      ],
    },
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectName || !affectedRoad || !plannedEndDate) {
      alert('Please fill in project name, affected road, and planned deadline.');
      return;
    }

    const assignedContractor = contractors.find((c) => c.id === contractorId);
    const chosenGeo = coordPresets[selectedCoordPreset] || coordPresets.ALKAPURI;

    const newProj = apiStore.createProject({
      projectName,
      projectType,
      description: description || 'Civic infrastructure improvement project verified under municipal works program.',
      department,
      city: 'Vadodara',
      affectedRoad,
      locationName: locationName || 'Vadodara, Gujarat',
      centerLocation: chosenGeo.center,
      geometry: {
        type: 'LineString',
        coordinates: chosenGeo.coords,
      },
      startDate,
      plannedEndDate,
      status: 'UPCOMING',
      trafficImpact,
      isVerified: true,
      isDemoData: true,
      sourceReference: sourceReference || 'VMC/ENG/GAZETTE/2026',
      sourceUrl: sourceUrl || undefined,
      lastVerifiedAt: new Date().toISOString(),
      isOfficialClosureConfirmed,
      closureDetails: isOfficialClosureConfirmed ? closureDetails : undefined,
      diversionRoute: diversionRoute || undefined,
      assignedContractorId: contractorId || undefined,
      contractorName: assignedContractor?.companyName || undefined,
    });

    onProjectCreated(newProj);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">
                Create & Verify Infrastructure Project
              </h2>
              <p className="text-xs text-slate-400">
                Register roadwork onto Vadodara spatial intelligence registry
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1 sm:col-span-2">
              <label className="font-semibold text-slate-300">Project Title *</label>
              <input
                type="text"
                required
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="e.g. Race Course Circle Stormwater Culvert Reconstruction"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-300">Project Type *</label>
              <select
                value={projectType}
                onChange={(e) => setProjectType(e.target.value as ProjectType)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
              >
                <option value="ASPHALT_RESURFACING">Asphalt Resurfacing</option>
                <option value="DRAINAGE_SEWER">Drainage & Sewer</option>
                <option value="FLYOVER_BRIDGE">Flyover / Bridge</option>
                <option value="UNDERPASS_REPAIR">Underpass Repair</option>
                <option value="ROAD_WIDENING">Road Widening</option>
                <option value="WATER_PIPELINE">Water Pipeline</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-300">Responsible Department *</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. Vadodara Municipal Corporation (VMC)"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="font-semibold text-slate-300">Affected Road Stretch *</label>
              <input
                type="text"
                required
                value={affectedRoad}
                onChange={(e) => setAffectedRoad(e.target.value)}
                placeholder="e.g. Chakli Circle to Bird Circle corridor"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-300">Work Start Date *</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-300">Planned Target Deadline *</label>
              <input
                type="date"
                required
                value={plannedEndDate}
                onChange={(e) => setPlannedEndDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-300">Traffic Impact</label>
              <select
                value={trafficImpact}
                onChange={(e) => setTrafficImpact(e.target.value as TrafficImpact)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
              >
                <option value="NONE">None (Off-carriageway)</option>
                <option value="LOW">Low (Minor shoulder slowdown)</option>
                <option value="POSSIBLE">Possible Delays</option>
                <option value="MEDIUM">Medium Impact</option>
                <option value="HIGH">High Congestion</option>
                <option value="ROAD_CLOSED">Road Closed</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-300">Assign Contractor</label>
              <select
                value={contractorId}
                onChange={(e) => setContractorId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
              >
                {contractors.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName} ({c.registrationId})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="font-semibold text-slate-300">Spatial Geometry Preset (Vadodara PostGIS LineString)</label>
              <select
                value={selectedCoordPreset}
                onChange={(e) => setSelectedCoordPreset(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500 font-mono text-[11px]"
              >
                <option value="OLD_PADRA">Old Padra Road: Chakli Circle ➔ Havmor Circle Corridor</option>
                <option value="AKOTA">Akota: Akota Bridge to Dandia Bazar Corridor</option>
                <option value="ALKAPURI">Alkapuri: RC Dutt Underpass Corridor</option>
                <option value="GOTRI">Gotri: Gotri-Sevasi Arterial Corridor</option>
              </select>
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="font-semibold text-slate-300">Official Gazetted Source Reference *</label>
              <input
                type="text"
                value={sourceReference}
                onChange={(e) => setSourceReference(e.target.value)}
                placeholder="e.g. VMC/ENG/TENDER/2026/891 Gazette Order"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Official Road Closure details (Strict policy: only if confirmed!) */}
          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isOfficialClosureConfirmed}
                onChange={(e) => setIsOfficialClosureConfirmed(e.target.checked)}
                className="rounded border-slate-700 text-amber-500 focus:ring-0"
              />
              <span className="font-semibold text-white">
                Officially Confirmed Road Closure Notice Issued
              </span>
            </label>
            <p className="text-[11px] text-slate-400">
              Only check if the District Collector or Police Commissioner has issued a gazetted restriction order.
            </p>

            {isOfficialClosureConfirmed && (
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <input
                  type="text"
                  value={closureDetails}
                  onChange={(e) => setClosureDetails(e.target.value)}
                  placeholder="e.g. Closed for 4-wheelers between 23:00 - 06:00 daily"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-white"
                />
                <input
                  type="text"
                  value={diversionRoute}
                  onChange={(e) => setDiversionRoute(e.target.value)}
                  placeholder="Official diversion route: e.g. Vehicles diverted via Jetalpur Flyover"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-white"
                />
              </div>
            )}
          </div>

          <div className="p-4 border-t border-slate-800 flex items-center justify-end gap-2 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-700 hover:bg-slate-800 text-slate-300 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl transition shadow-md shadow-amber-500/20"
            >
              Create & Publish Project
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
