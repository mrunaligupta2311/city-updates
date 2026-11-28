import React, { useState } from 'react';
import { Project, RoadDamage, RoutePlan, LatLng } from '../../types';
import { CityMap } from '../map/CityMap';
import { RoutePanel } from '../map/RoutePanel';
import { ProjectDetailDrawer } from '../map/ProjectDetailDrawer';
import { useNotifications } from '../../context/NotificationContext';
import {
  Smartphone,
  Monitor,
  AlertTriangle,
  Info,
  Calendar,
  Construction,
  Search,
  MapPin,
  ChevronUp,
  ChevronDown
} from 'lucide-react';

interface CitizenViewProps {
  projects: Project[];
  roadDamages: RoadDamage[];
}

export const CitizenView: React.FC<CitizenViewProps> = ({ projects, roadDamages }) => {
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [selectedDamage, setSelectedDamage] = useState<RoadDamage | null>(null);
  const [activeRoute, setActiveRoute] = useState<RoutePlan | null>(null);
  const [isMobileFrame, setIsMobileFrame] = useState(false);
  const [isRoutePanelOpen, setIsRoutePanelOpen] = useState(true);
  const [currentLocation, setCurrentLocation] = useState<LatLng>({
    lat: 22.2982,
    lng: 73.1856, // Akota Vadodara default location
  });

  const { recentToast, dismissToast } = useNotifications();

  return (
    <div className="relative w-full h-[calc(100vh-4rem)] overflow-hidden flex flex-col bg-slate-950">
      {/* Real-time Toast Alert (e.g. 2-Day Start Advance Reminder) */}
      {recentToast && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 w-11/12 max-w-lg bg-slate-900/95 border-2 border-amber-500/50 shadow-2xl rounded-2xl p-4 backdrop-blur-xl animate-in slide-in-from-top-4 duration-300">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-amber-400 animate-pulse" />
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
                  Advance Citizen Alert (2-Day Start Notice)
                </span>
                <h4 className="text-xs sm:text-sm font-bold text-white">
                  {recentToast.title}
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {recentToast.message}
                </p>
              </div>
            </div>
            <button
              onClick={dismissToast}
              className="text-slate-400 hover:text-white text-xs px-2 py-1 rounded bg-slate-800"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Viewport frame wrapper (supports desktop full-width and mobile app mockup) */}
      <div
        className={`w-full h-full flex items-center justify-center transition-all duration-300 ${
          isMobileFrame ? 'p-2 sm:p-6 bg-slate-950/80' : ''
        }`}
      >
        <div
          className={`relative w-full h-full overflow-hidden transition-all duration-300 ${
            isMobileFrame
              ? 'max-w-md h-[840px] rounded-[38px] border-8 border-slate-800 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.9)] ring-1 ring-slate-700'
              : ''
          }`}
        >
          {/* Mobile Phone Mockup Notch if frame is on */}
          {isMobileFrame && (
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-36 h-5 bg-slate-800 rounded-b-xl z-40 flex items-center justify-center">
              <div className="w-12 h-1.5 bg-slate-700 rounded-full"></div>
            </div>
          )}

          {/* Map Foundation */}
          <CityMap
            projects={projects}
            roadDamages={roadDamages}
            selectedProject={selectedProject}
            selectedDamage={selectedDamage}
            activeRoute={activeRoute}
            currentLocation={currentLocation}
            onSelectProject={(proj) => {
              setSelectedProject(proj);
              setSelectedDamage(null);
            }}
            onSelectDamage={(dmg) => {
              setSelectedDamage(dmg);
              setSelectedProject(null);
            }}
            onLocationUpdate={(loc) => setCurrentLocation(loc)}
          />

          {/* Floating Route & Search Panel (Top-Left) */}
          <div className="absolute top-4 left-4 z-30 max-w-sm sm:max-w-md w-[calc(100%-2rem)] sm:w-auto">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsRoutePanelOpen(!isRoutePanelOpen)}
                  className="bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-200 px-3 py-1.5 rounded-xl text-xs font-semibold shadow-xl backdrop-blur-md flex items-center gap-1.5 transition"
                >
                  <Search className="w-3.5 h-3.5 text-amber-400" />
                  <span>{isRoutePanelOpen ? 'Hide Route Planning' : 'Plan A ➔ B Route'}</span>
                  {isRoutePanelOpen ? (
                    <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  )}
                </button>

                {/* Mobile View Toggle */}
                <button
                  onClick={() => setIsMobileFrame(!isMobileFrame)}
                  title={isMobileFrame ? 'Switch to Full Desktop View' : 'Simulate Mobile App View'}
                  className="bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white px-2.5 py-1.5 rounded-xl text-xs font-medium shadow-xl backdrop-blur-md flex items-center gap-1 transition"
                >
                  {isMobileFrame ? (
                    <>
                      <Monitor className="w-3.5 h-3.5 text-sky-400" />
                      <span className="hidden sm:inline">Desktop</span>
                    </>
                  ) : (
                    <>
                      <Smartphone className="w-3.5 h-3.5 text-amber-400" />
                      <span className="hidden sm:inline">Mobile Frame</span>
                    </>
                  )}
                </button>
              </div>

              {isRoutePanelOpen && (
                <div className="animate-in fade-in slide-in-from-top-2 duration-150">
                  <RoutePanel
                    currentLocation={currentLocation}
                    activeRoute={activeRoute}
                    onRouteCalculated={(route) => setActiveRoute(route)}
                    onClearRoute={() => setActiveRoute(null)}
                    onSelectProject={(proj) => setSelectedProject(proj)}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Road Damage Detail Mini-Card (if damage selected) */}
          {selectedDamage && (
            <div className="absolute bottom-6 right-4 z-40 max-w-sm w-[calc(100%-2rem)] sm:w-auto bg-slate-900/95 border border-rose-500/40 rounded-2xl shadow-2xl p-4 backdrop-blur-md text-slate-100 space-y-2">
              <div className="flex items-center justify-between pb-1 border-b border-slate-800">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold uppercase">
                  🔴 Road Damage Indicator
                </span>
                <button
                  onClick={() => setSelectedDamage(null)}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Close
                </button>
              </div>
              <h4 className="font-bold text-white text-sm">
                {selectedDamage.damageType.replace(/_/g, ' ')}
              </h4>
              <p className="text-xs text-amber-300 font-medium">
                {selectedDamage.roadName}
              </p>
              <p className="text-xs text-slate-300">
                {selectedDamage.remarks}
              </p>
              <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                <span>Reported: {selectedDamage.detectedDate}</span>
                <span className="font-semibold text-rose-300 uppercase">
                  Status: {selectedDamage.status.replace(/_/g, ' ')}
                </span>
              </div>
            </div>
          )}

          {/* Project Detail Drawer (Slide-Over) */}
          <ProjectDetailDrawer
            project={selectedProject}
            onClose={() => setSelectedProject(null)}
            onSetAsRouteDestination={(proj) => {
              // Automatically set destination and compute route from current location
              setActiveRoute(null);
              setIsRoutePanelOpen(true);
            }}
          />
        </div>
      </div>
    </div>
  );
};
