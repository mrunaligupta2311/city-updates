import React, { useState, useEffect } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Polyline,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import { LatLng, Project, RoadDamage, RoutePlan } from '../../types';
import { VADODARA_CENTER } from '../../services/maps';
import {
  Crosshair,
  Layers,
  Maximize2
} from 'lucide-react';

interface CityMapProps {
  projects: Project[];
  roadDamages: RoadDamage[];
  selectedProject: Project | null;
  selectedDamage: RoadDamage | null;
  activeRoute: RoutePlan | null;
  currentLocation: LatLng;
  onSelectProject: (project: Project) => void;
  onSelectDamage: (damage: RoadDamage) => void;
  onLocationUpdate?: (coord: LatLng) => void;
}

// Custom Leaflet DivIcons to replace default png icons
const createProjectIcon = (project: Project, isSelected: boolean) => {
  let bgClass = 'bg-amber-500 border-amber-300 text-slate-950';
  let symbol = '🚧';

  if (project.status === 'UPCOMING') {
    bgClass = 'bg-sky-500 border-sky-300 text-slate-950';
    symbol = '📅';
  } else if (project.status === 'COMPLETED') {
    bgClass = 'bg-emerald-500 border-emerald-300 text-slate-950';
    symbol = '✅';
  }

  const ringClass = isSelected ? 'ring-4 ring-amber-400 scale-125' : '';

  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: `
      <div class="cursor-pointer transform transition-all duration-200 hover:scale-125 flex items-center justify-center">
        <div class="px-2 py-1 rounded-full shadow-2xl border-2 ${bgClass} ${ringClass} flex items-center gap-1 font-bold text-[11px] whitespace-nowrap">
          <span>${symbol}</span>
          <span class="max-w-[100px] truncate">${project.affectedRoad.split(' to ')[0]}</span>
        </div>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
};

const createDamageIcon = (dmg: RoadDamage, isSelected: boolean) => {
  const ringClass = isSelected ? 'ring-4 ring-rose-400 scale-125' : '';
  const isResolved = dmg.status === 'RESOLVED';

  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: `
      <div class="cursor-pointer transform transition-all duration-200 hover:scale-125 flex items-center justify-center">
        <div class="px-2 py-0.5 rounded-lg shadow-xl border-2 ${
          isResolved
            ? 'bg-emerald-600 border-emerald-400 text-white'
            : 'bg-rose-600 border-rose-400 text-white animate-pulse'
        } ${ringClass} flex items-center gap-1 font-bold text-[10px] uppercase">
          <span>⚠️</span>
          <span>${dmg.damageType.replace(/_/g, ' ')}</span>
        </div>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
};

const createUserLocationIcon = () => {
  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: `
      <div class="relative flex items-center justify-center">
        <span class="animate-ping absolute inline-flex h-6 w-6 rounded-full bg-sky-400 opacity-60"></span>
        <div class="relative w-4 h-4 rounded-full bg-sky-500 border-2 border-white shadow-xl"></div>
      </div>
    `,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
};

// Map Camera & View Controller
const LeafletMapController: React.FC<{
  centerTarget: LatLng | null;
  zoomTarget: number | null;
  activeRoute: RoutePlan | null;
}> = ({ centerTarget, zoomTarget, activeRoute }) => {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    if (centerTarget) {
      map.flyTo([centerTarget.lat, centerTarget.lng], zoomTarget || map.getZoom(), {
        duration: 1.2,
      });
    }
  }, [map, centerTarget, zoomTarget]);

  useEffect(() => {
    if (!map || !activeRoute || activeRoute.pathCoordinates.length === 0) return;
    const latLngs = activeRoute.pathCoordinates.map(
      (pt) => [pt.lat, pt.lng] as [number, number]
    );
    const bounds = L.latLngBounds(latLngs);
    map.fitBounds(bounds, { padding: [50, 50] });
  }, [map, activeRoute]);

  return null;
};

export const CityMap: React.FC<CityMapProps> = ({
  projects,
  roadDamages,
  selectedProject,
  selectedDamage,
  activeRoute,
  currentLocation,
  onSelectProject,
  onSelectDamage,
  onLocationUpdate,
}) => {
  const [centerTarget, setCenterTarget] = useState<LatLng | null>(null);
  const [zoomTarget, setZoomTarget] = useState<number | null>(null);
  const [showProjects, setShowProjects] = useState(true);
  const [showDamages, setShowDamages] = useState(true);
  const [showPolylines, setShowPolylines] = useState(true);
  const [locating, setLocating] = useState(false);
  const [userLocation, setUserLocation] = useState<LatLng>(currentLocation);

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setUserLocation(coords);
        setCenterTarget(coords);
        setZoomTarget(15);
        if (onLocationUpdate) onLocationUpdate(coords);
        setLocating(false);
      },
      (err) => {
        console.warn('Geolocation fallback to Vadodara Akota:', err);
        const fallback = { lat: 22.2982, lng: 73.1856 };
        setUserLocation(fallback);
        setCenterTarget(fallback);
        setZoomTarget(15);
        setLocating(false);
      },
      { timeout: 8000, enableHighAccuracy: true }
    );
  };

  const handleRecenterVadodara = () => {
    setCenterTarget(VADODARA_CENTER);
    setZoomTarget(13);
  };

  return (
    <div className="relative w-full h-full min-h-[500px] overflow-hidden bg-slate-950">
      <MapContainer
        center={[VADODARA_CENTER.lat, VADODARA_CENTER.lng]}
        zoom={13}
        scrollWheelZoom={true}
        className="w-full h-full"
      >
        {/* OpenStreetMap Tile Layer */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors | City Updates'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <LeafletMapController
          centerTarget={centerTarget}
          zoomTarget={zoomTarget}
          activeRoute={activeRoute}
        />

        {/* User Location Marker */}
        <Marker
          position={[userLocation.lat, userLocation.lng]}
          icon={createUserLocationIcon()}
        />

        {/* Project Road Segment Polylines */}
        {showPolylines &&
          projects.map((proj) => {
            if (
              !proj.geometry ||
              proj.geometry.type !== 'LineString' ||
              proj.geometry.coordinates.length < 2
            ) {
              return null;
            }

            let strokeColor = '#f59e0b'; // Amber for ongoing
            if (proj.status === 'UPCOMING') strokeColor = '#38bdf8'; // Sky blue
            if (proj.status === 'COMPLETED') strokeColor = '#10b981'; // Emerald
            if (proj.isOfficialClosureConfirmed) strokeColor = '#f43f5e'; // Rose

            const polylinePositions = proj.geometry.coordinates.map(
              (c) => [c.lat, c.lng] as [number, number]
            );

            return (
              <Polyline
                key={`poly-${proj.id}`}
                positions={polylinePositions}
                pathOptions={{
                  color: strokeColor,
                  weight: 6,
                  opacity: 0.9,
                }}
                eventHandlers={{
                  click: () => onSelectProject(proj),
                }}
              />
            );
          })}

        {/* Active Route Polyline */}
        {activeRoute && activeRoute.pathCoordinates.length > 1 && (
          <Polyline
            key="active-route-line"
            positions={activeRoute.pathCoordinates.map(
              (c) => [c.lat, c.lng] as [number, number]
            )}
            pathOptions={{
              color: '#2563eb', // Royal Blue
              weight: 7,
              opacity: 0.95,
            }}
          />
        )}

        {/* Project Markers */}
        {showProjects &&
          projects.map((proj) => {
            const isSelected = selectedProject?.id === proj.id;
            return (
              <Marker
                key={proj.id}
                position={[proj.centerLocation.lat, proj.centerLocation.lng]}
                icon={createProjectIcon(proj, isSelected)}
                eventHandlers={{
                  click: () => onSelectProject(proj),
                }}
              />
            );
          })}

        {/* Road Damage Markers */}
        {showDamages &&
          roadDamages.map((dmg) => {
            const isSelected = selectedDamage?.id === dmg.id;
            return (
              <Marker
                key={dmg.id}
                position={[dmg.location.lat, dmg.location.lng]}
                icon={createDamageIcon(dmg, isSelected)}
                eventHandlers={{
                  click: () => onSelectDamage(dmg),
                }}
              />
            );
          })}
      </MapContainer>

      {/* Floating Map Controls */}
      <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
        {/* Locate Me */}
        <button
          onClick={handleLocateMe}
          disabled={locating}
          title="Pan to current GPS location"
          className="w-10 h-10 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-slate-700 shadow-xl flex items-center justify-center transition backdrop-blur-md cursor-pointer"
        >
          <Crosshair
            className={`w-4 h-4 ${locating ? 'animate-spin text-amber-400' : 'text-slate-300'}`}
          />
        </button>

        {/* Recenter Vadodara */}
        <button
          onClick={handleRecenterVadodara}
          title="Reset View to Vadodara Central"
          className="w-10 h-10 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-slate-700 shadow-xl flex items-center justify-center transition backdrop-blur-md cursor-pointer"
        >
          <Maximize2 className="w-4 h-4 text-slate-300" />
        </button>
      </div>

      {/* Floating Layer Filter Controls (Bottom-Left) */}
      <div className="absolute bottom-6 left-4 z-10 bg-slate-900/95 border border-slate-800 rounded-xl shadow-2xl p-2.5 backdrop-blur-md text-xs text-slate-200 flex flex-wrap gap-2 items-center">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1 mr-1">
          <Layers className="w-3.5 h-3.5 text-amber-400" />
          <span>Overlays</span>
        </span>

        <button
          onClick={() => setShowProjects(!showProjects)}
          className={`px-2 py-1 rounded-md transition flex items-center gap-1 text-[11px] font-medium border cursor-pointer ${
            showProjects
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
              : 'bg-slate-800/60 text-slate-500 border-slate-700'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-amber-400"></span>
          <span>Roadworks ({projects.length})</span>
        </button>

        <button
          onClick={() => setShowDamages(!showDamages)}
          className={`px-2 py-1 rounded-md transition flex items-center gap-1 text-[11px] font-medium border cursor-pointer ${
            showDamages
              ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
              : 'bg-slate-800/60 text-slate-500 border-slate-700'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-rose-400"></span>
          <span>Road Damage ({roadDamages.length})</span>
        </button>

        <button
          onClick={() => setShowPolylines(!showPolylines)}
          className={`px-2 py-1 rounded-md transition flex items-center gap-1 text-[11px] font-medium border cursor-pointer ${
            showPolylines
              ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
              : 'bg-slate-800/60 text-slate-500 border-slate-700'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-sky-400"></span>
          <span>Corridor Lines</span>
        </button>
      </div>
    </div>
  );
};
