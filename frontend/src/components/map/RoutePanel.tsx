import React, { useState, useEffect } from 'react';
import { LatLng, RoutePlan, Project } from '../../types';
import {
  VADODARA_LANDMARKS,
  computeRouteAndImpacts,
  searchLocations,
  VadodaraLandmark,
} from '../../services/maps';
import {
  Navigation,
  AlertTriangle,
  ArrowRight,
  RotateCcw,
  Clock,
  Compass,
  CheckCircle2,
  X,
  MapPin,
  ChevronRight,
  ExternalLink,
  Loader2
} from 'lucide-react';

interface RoutePanelProps {
  currentLocation: LatLng;
  activeRoute: RoutePlan | null;
  onRouteCalculated: (route: RoutePlan) => void;
  onClearRoute: () => void;
  onSelectProject: (project: Project) => void;
}

export const RoutePanel: React.FC<RoutePanelProps> = ({
  currentLocation,
  activeRoute,
  onRouteCalculated,
  onClearRoute,
  onSelectProject,
}) => {
  const [originText, setOriginText] = useState('Chakli Circle, Vadodara');
  const [destinationText, setDestinationText] = useState('Vadodara Railway Station');
  const [originCoord, setOriginCoord] = useState<LatLng>({ lat: 22.3052, lng: 73.1632 });
  const [destCoord, setDestCoord] = useState<LatLng>({ lat: 22.3112, lng: 73.1895 });
  const [showSearchDropdown, setShowSearchDropdown] = useState<'ORIGIN' | 'DEST' | null>(null);
  const [searchResults, setSearchResults] = useState<VadodaraLandmark[]>(VADODARA_LANDMARKS);
  const [isSearching, setIsSearching] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);

  const presetRoutes = [
    {
      label: 'Chakli Circle ➔ Havmor Circle (Impact Test)',
      orig: VADODARA_LANDMARKS.find((l) => l.id === 'lm-chakli')!,
      dest: VADODARA_LANDMARKS.find((l) => l.id === 'lm-havmor')!,
    },
    {
      label: 'Akota ➔ Dandia Bazar (Bridge Resurfacing)',
      orig: VADODARA_LANDMARKS.find((l) => l.id === 'lm-akota')!,
      dest: VADODARA_LANDMARKS.find((l) => l.id === 'lm-dandia')!,
    },
    {
      label: 'Station ➔ Alkapuri Subway (Night Diversion)',
      orig: VADODARA_LANDMARKS.find((l) => l.id === 'lm-station')!,
      dest: VADODARA_LANDMARKS.find((l) => l.id === 'lm-alkapuri')!,
    },
  ];

  // Dynamic OpenStreetMap / Nominatim search debounced
  useEffect(() => {
    if (!showSearchDropdown) return;
    const query = showSearchDropdown === 'ORIGIN' ? originText : destinationText;
    if (!query.trim()) {
      setSearchResults(VADODARA_LANDMARKS);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(async () => {
      const results = await searchLocations(query);
      setSearchResults(results.length > 0 ? results : VADODARA_LANDMARKS);
      setIsSearching(false);
    }, 300);

    return () => clearTimeout(timer);
  }, [originText, destinationText, showSearchDropdown]);

  const handleCompute = async (orig: LatLng, oName: string, dest: LatLng, dName: string) => {
    setIsCalculating(true);
    try {
      const calculated = await computeRouteAndImpacts(orig, oName, dest, dName);
      onRouteCalculated(calculated);
    } catch (err) {
      console.error('Route calculation error:', err);
    } finally {
      setIsCalculating(false);
    }
  };

  const handleSelectPreset = (preset: typeof presetRoutes[0]) => {
    setOriginText(preset.orig.name);
    setOriginCoord(preset.orig.location);
    setDestinationText(preset.dest.name);
    setDestCoord(preset.dest.location);
    handleCompute(
      preset.orig.location,
      preset.orig.name,
      preset.dest.location,
      preset.dest.name
    );
  };

  const handleSelectLandmark = (landmark: VadodaraLandmark, type: 'ORIGIN' | 'DEST') => {
    if (type === 'ORIGIN') {
      setOriginText(landmark.name);
      setOriginCoord(landmark.location);
      setShowSearchDropdown(null);
      if (destCoord) {
        handleCompute(landmark.location, landmark.name, destCoord, destinationText);
      }
    } else {
      setDestinationText(landmark.name);
      setDestCoord(landmark.location);
      setShowSearchDropdown(null);
      if (originCoord) {
        handleCompute(originCoord, originText, landmark.location, landmark.name);
      }
    }
  };

  const handleUseCurrentLocation = () => {
    setOriginText('Current Location (Vadodara)');
    setOriginCoord(currentLocation);
    setShowSearchDropdown(null);
    if (destCoord) {
      handleCompute(currentLocation, 'Current Location', destCoord, destinationText);
    }
  };

  return (
    <div className="bg-slate-900/95 border border-slate-800 rounded-2xl shadow-2xl p-4 sm:p-5 backdrop-blur-md text-slate-100 max-w-md w-full space-y-4">
      {/* Route Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center">
            <Navigation className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white tracking-tight">
              Route Impact Intelligence
            </h3>
            <p className="text-[11px] text-slate-400">
              OpenStreetMap + Civic Corridor Analysis
            </p>
          </div>
        </div>

        {activeRoute && (
          <button
            onClick={onClearRoute}
            className="text-xs text-slate-400 hover:text-white flex items-center gap-1 transition"
          >
            <RotateCcw className="w-3 h-3" />
            Clear
          </button>
        )}
      </div>

      {/* Input Fields for A -> B */}
      <div className="space-y-2 relative">
        {/* Origin */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-slate-900"></span>
          </div>
          <input
            type="text"
            value={originText}
            onFocus={() => setShowSearchDropdown('ORIGIN')}
            onChange={(e) => setOriginText(e.target.value)}
            placeholder="Choose starting point"
            className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-8 pr-8 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition"
          />
          {originText && (
            <button
              onClick={() => setOriginText('')}
              className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-500 hover:text-slate-300"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Destination */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 border-2 border-slate-900"></span>
          </div>
          <input
            type="text"
            value={destinationText}
            onFocus={() => setShowSearchDropdown('DEST')}
            onChange={(e) => setDestinationText(e.target.value)}
            placeholder="Choose destination"
            className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-8 pr-8 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition"
          />
          {destinationText && (
            <button
              onClick={() => setDestinationText('')}
              className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-500 hover:text-slate-300"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Search Autocomplete Dropdown (Nominatim + Vadodara Directory) */}
        {showSearchDropdown && (
          <div className="absolute left-0 right-0 top-full mt-1 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-2 z-50 max-h-56 overflow-y-auto">
            <div className="flex items-center justify-between pb-1.5 px-2 border-b border-slate-800">
              <span className="text-[10px] font-semibold text-slate-400 uppercase flex items-center gap-1.5">
                Vadodara Places
                {isSearching && <Loader2 className="w-3 h-3 animate-spin text-amber-400" />}
              </span>
              <button
                onClick={() => setShowSearchDropdown(null)}
                className="text-slate-500 hover:text-slate-300"
              >
                <X className="w-3 h-3" />
              </button>
            </div>

            {showSearchDropdown === 'ORIGIN' && (
              <button
                onClick={handleUseCurrentLocation}
                className="w-full text-left p-2 rounded-lg text-xs hover:bg-slate-800 text-sky-400 flex items-center gap-2 transition"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Use Current Location</span>
              </button>
            )}

            <div className="space-y-0.5 mt-1">
              {searchResults.map((lm) => (
                <button
                  key={lm.id}
                  onClick={() => handleSelectLandmark(lm, showSearchDropdown)}
                  className="w-full text-left p-2 rounded-lg text-xs hover:bg-slate-800 text-slate-200 flex items-center justify-between transition"
                >
                  <div className="truncate pr-2">
                    <span className="font-medium text-white block">{lm.name}</span>
                    <span className="text-[10px] text-slate-400">{lm.area}</span>
                  </div>
                  <ChevronRight className="w-3 h-3 text-slate-500" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Compute Button */}
      <div className="flex gap-2">
        <button
          disabled={isCalculating}
          onClick={() =>
            handleCompute(originCoord, originText, destCoord, destinationText)
          }
          className="flex-1 py-2 px-3 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition shadow-md shadow-amber-500/20"
        >
          {isCalculating ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Analyzing Route Corridor...</span>
            </>
          ) : (
            <>
              <span>Calculate Route & Impacts</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </div>

      {/* Preset Route Shortcuts */}
      <div className="space-y-1.5 pt-1">
        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
          Quick Vadodara Test Corridors
        </span>
        <div className="space-y-1">
          {presetRoutes.map((p, idx) => (
            <button
              key={idx}
              onClick={() => handleSelectPreset(p)}
              className="w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] bg-slate-950/50 hover:bg-slate-800 border border-slate-800/80 text-slate-300 hover:text-white transition flex items-center justify-between"
            >
              <span className="truncate pr-2">{p.label}</span>
              <ChevronRight className="w-3 h-3 text-slate-500 shrink-0" />
            </button>
          ))}
        </div>
      </div>

      {/* Active Route Summary & Impact Warnings */}
      {activeRoute && (
        <div className="space-y-3 pt-2 border-t border-slate-800 animate-in fade-in duration-200">
          {/* Metrics */}
          <div className="flex items-center justify-between bg-slate-950/70 p-2.5 rounded-xl border border-slate-800 text-xs">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-400" />
              <div>
                <span className="font-bold text-white text-sm">
                  ~{activeRoute.durationMinutes} mins
                </span>
                <span className="text-[11px] text-slate-400 ml-1.5">
                  ({activeRoute.distanceKm} km)
                </span>
              </div>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              OpenStreetMap + OSRM
            </span>
          </div>

          {/* Impact Intelligence Alert */}
          {activeRoute.impacts.length > 0 ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                <AlertTriangle className="w-4 h-4 animate-pulse text-amber-400" />
                <span>⚠️ Construction Detected on Route</span>
              </div>

              <div className="space-y-2">
                {activeRoute.impacts.map((impact, idx) => (
                  <div
                    key={idx}
                    onClick={() => onSelectProject(impact.affectedProject)}
                    className={`p-3 rounded-xl border text-xs cursor-pointer transition ${
                      impact.impactLevel === 'CRITICAL'
                        ? 'bg-rose-950/30 border-rose-500/40 hover:border-rose-400'
                        : 'bg-amber-950/25 border-amber-500/30 hover:border-amber-400'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-white text-xs">
                          {impact.affectedProject.projectName}
                        </h4>
                        <p className="text-[11px] text-amber-300 font-medium">
                          {impact.affectedRoad}
                        </p>
                      </div>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-slate-300 shrink-0">
                        ~{impact.impactDistanceMeters}m away
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-300 mt-1.5 leading-relaxed">
                      {impact.warningMessage}
                    </p>

                    <div className="flex items-center justify-between pt-2 mt-2 border-t border-slate-800/80 text-[10px]">
                      <span className="text-slate-400">
                        Target: {impact.affectedProject.plannedEndDate}
                      </span>
                      <span className="text-amber-400 font-semibold hover:underline flex items-center gap-0.5">
                        Details & Source <ExternalLink className="w-2.5 h-2.5" />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-emerald-950/20 border border-emerald-500/30 p-2.5 rounded-xl text-xs flex items-center gap-2 text-emerald-300">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                Clear Route: No known road construction within 300 meters of this path.
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
