import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { apiStore } from '../../services/api';
import { UserRole } from '../../types';
import {
  Bell,
  MapPin,
  Shield,
  HardHat,
  Landmark,
  User,
  Sparkles,
  RotateCcw,
  CheckCircle,
  AlertTriangle,
  ChevronDown
} from 'lucide-react';

interface NavbarProps {
  activeView: 'MAP' | 'GOV_DASHBOARD' | 'CONTRACTOR_DASHBOARD' | 'ADMIN_DASHBOARD';
  setActiveView: (view: 'MAP' | 'GOV_DASHBOARD' | 'CONTRACTOR_DASHBOARD' | 'ADMIN_DASHBOARD') => void;
  onOpenNotifications: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeView,
  setActiveView,
  onOpenNotifications,
}) => {
  const { currentUser, currentRole, switchRole } = useAuth();
  const { unreadCount, trigger2DayAdvanceAlert } = useNotifications();
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [showCityMenu, setShowCityMenu] = useState(false);
  const [selectedCity, setSelectedCity] = useState('Vadodara, Gujarat');

  const availableCities = [
    { name: 'Vadodara, Gujarat', active: true, tag: 'Active Zone' },
    { name: 'Ahmedabad, Gujarat', active: false, tag: 'Phase 2 Expansion' },
    { name: 'Surat, Gujarat', active: false, tag: 'Phase 2 Expansion' },
    { name: 'Rajkot, Gujarat', active: false, tag: 'Phase 2 Expansion' },
  ];

  const handleRoleSelect = (role: UserRole) => {
    switchRole(role);
    setShowRoleMenu(false);
    if (role === 'CITIZEN') setActiveView('MAP');
    else if (role === 'GOVERNMENT') setActiveView('GOV_DASHBOARD');
    else if (role === 'CONTRACTOR') setActiveView('CONTRACTOR_DASHBOARD');
    else if (role === 'ADMIN') setActiveView('ADMIN_DASHBOARD');
  };

  const handleResetData = () => {
    if (confirm('Reset demo database to original Vadodara seeds? This reloads initial projects, audits, and deadlines.')) {
      apiStore.resetToDefaults();
      window.location.reload();
    }
  };

  return (
    <header className="bg-slate-900/90 border-b border-slate-800 text-slate-100 sticky top-0 z-40 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
        {/* Logo and Brand */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveView('MAP')}
            className="flex items-center gap-2.5 text-left group transition"
          >
            <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-amber-500 to-amber-400 flex items-center justify-center text-slate-950 font-black shadow-md shadow-amber-500/20 group-hover:scale-105 transition">
              CU
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-base sm:text-lg tracking-tight text-white">
                  CITY UPDATES
                </span>
                <span className="hidden md:inline-flex text-[10px] font-semibold bg-amber-500/20 text-amber-400 border border-amber-500/30 px-1.5 py-0.5 rounded uppercase tracking-wider">
                  Vadodara Smart Infra
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block font-medium">
                Know What's Coming to Your Roads.
              </p>
            </div>
          </button>

          {/* City Selector Dropdown */}
          <div className="relative hidden lg:block ml-2">
            <button
              onClick={() => setShowCityMenu(!showCityMenu)}
              className="flex items-center gap-1.5 text-xs text-slate-300 bg-slate-800/80 hover:bg-slate-800 border border-slate-700 px-2.5 py-1.5 rounded-md transition"
            >
              <MapPin className="w-3.5 h-3.5 text-amber-400" />
              <span>{selectedCity}</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {showCityMenu && (
              <div className="absolute top-full mt-1.5 left-0 w-56 bg-slate-900 border border-slate-700 rounded-lg shadow-xl py-1 z-50">
                <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-400 border-b border-slate-800">
                  Select Geographic Coverage
                </div>
                {availableCities.map((city) => (
                  <button
                    key={city.name}
                    disabled={!city.active}
                    onClick={() => {
                      setSelectedCity(city.name);
                      setShowCityMenu(false);
                    }}
                    className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between ${
                      city.active
                        ? 'hover:bg-slate-800 text-slate-200 cursor-pointer'
                        : 'opacity-40 cursor-not-allowed text-slate-500'
                    }`}
                  >
                    <span>{city.name}</span>
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded font-mono ${
                        city.active
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {city.tag}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* View Switchers & Role Navigation */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Main Navigation Views */}
          <nav className="hidden md:flex items-center bg-slate-950/60 p-1 rounded-lg border border-slate-800">
            <button
              onClick={() => setActiveView('MAP')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition flex items-center gap-1.5 ${
                activeView === 'MAP'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Public Map</span>
            </button>

            {(currentRole === 'GOVERNMENT' || currentRole === 'ADMIN') && (
              <button
                onClick={() => setActiveView('GOV_DASHBOARD')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition flex items-center gap-1.5 ${
                  activeView === 'GOV_DASHBOARD'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Landmark className="w-3.5 h-3.5" />
                <span>Government Portal</span>
              </button>
            )}

            {(currentRole === 'CONTRACTOR' || currentRole === 'ADMIN') && (
              <button
                onClick={() => setActiveView('CONTRACTOR_DASHBOARD')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition flex items-center gap-1.5 ${
                  activeView === 'CONTRACTOR_DASHBOARD'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <HardHat className="w-3.5 h-3.5" />
                <span>Contractor Desk</span>
              </button>
            )}

            {currentRole === 'ADMIN' && (
              <button
                onClick={() => setActiveView('ADMIN_DASHBOARD')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition flex items-center gap-1.5 ${
                  activeView === 'ADMIN_DASHBOARD'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>System Admin</span>
              </button>
            )}
          </nav>

          {/* Quick Simulation Trigger for Phase 1 Criteria */}
          <button
            onClick={trigger2DayAdvanceAlert}
            title="Simulate 2-day start notification on citizen route"
            className="hidden sm:flex items-center gap-1.5 text-xs font-medium text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 px-2.5 py-1.5 rounded-md transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            <span className="hidden xl:inline">Test 2-Day Start Alert</span>
            <span className="xl:hidden">Alert Test</span>
          </button>

          {/* Notifications Bell */}
          <button
            onClick={onOpenNotifications}
            className="relative p-2 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700 transition"
            aria-label="View notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 text-slate-950 text-[10px] font-bold rounded-full flex items-center justify-center animate-bounce">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Role Switcher Button & Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowRoleMenu(!showRoleMenu)}
              className="flex items-center gap-2 bg-slate-800/90 hover:bg-slate-800 border border-slate-700 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium text-slate-200 transition"
            >
              <div
                className={`w-2 h-2 rounded-full ${
                  currentRole === 'CITIZEN'
                    ? 'bg-emerald-400'
                    : currentRole === 'GOVERNMENT'
                    ? 'bg-sky-400'
                    : currentRole === 'CONTRACTOR'
                    ? 'bg-amber-400'
                    : 'bg-purple-400'
                }`}
              />
              <span className="max-w-[100px] sm:max-w-[130px] truncate">
                {currentUser.name}
              </span>
              <span className="text-[10px] uppercase font-mono px-1 py-0.2 rounded bg-slate-700 text-slate-300">
                {currentRole}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {showRoleMenu && (
              <div className="absolute right-0 mt-2 w-72 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="px-3 py-2 border-b border-slate-800">
                  <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    Role-Based Access Switcher
                  </p>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Switch user to test role-specific workflows
                  </p>
                </div>

                <div className="space-y-1 py-1.5">
                  <button
                    onClick={() => handleRoleSelect('CITIZEN')}
                    className={`w-full flex items-start gap-2.5 p-2 rounded-lg text-left transition ${
                      currentRole === 'CITIZEN' ? 'bg-slate-800 text-amber-300' : 'hover:bg-slate-800/60 text-slate-300'
                    }`}
                  >
                    <User className="w-4 h-4 mt-0.5 text-emerald-400" />
                    <div>
                      <div className="text-xs font-semibold flex items-center gap-1.5">
                        Citizen (Public Map)
                        {currentRole === 'CITIZEN' && <CheckCircle className="w-3 h-3 text-emerald-400" />}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Ananya Sharma • Map-first civic alerts & routes
                      </div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleRoleSelect('GOVERNMENT')}
                    className={`w-full flex items-start gap-2.5 p-2 rounded-lg text-left transition ${
                      currentRole === 'GOVERNMENT' ? 'bg-slate-800 text-amber-300' : 'hover:bg-slate-800/60 text-slate-300'
                    }`}
                  >
                    <Landmark className="w-4 h-4 mt-0.5 text-sky-400" />
                    <div>
                      <div className="text-xs font-semibold flex items-center gap-1.5">
                        Government / VMC Officer
                        {currentRole === 'GOVERNMENT' && <CheckCircle className="w-3 h-3 text-sky-400" />}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        K. B. Shah (Exec. Eng.) • Verifications & extensions
                      </div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleRoleSelect('CONTRACTOR')}
                    className={`w-full flex items-start gap-2.5 p-2 rounded-lg text-left transition ${
                      currentRole === 'CONTRACTOR' ? 'bg-slate-800 text-amber-300' : 'hover:bg-slate-800/60 text-slate-300'
                    }`}
                  >
                    <HardHat className="w-4 h-4 mt-0.5 text-amber-400" />
                    <div>
                      <div className="text-xs font-semibold flex items-center gap-1.5">
                        Contractor
                        {currentRole === 'CONTRACTOR' && <CheckCircle className="w-3 h-3 text-amber-400" />}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Rajesh Patel • 2-Day deadline & extension flow
                      </div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleRoleSelect('ADMIN')}
                    className={`w-full flex items-start gap-2.5 p-2 rounded-lg text-left transition ${
                      currentRole === 'ADMIN' ? 'bg-slate-800 text-amber-300' : 'hover:bg-slate-800/60 text-slate-300'
                    }`}
                  >
                    <Shield className="w-4 h-4 mt-0.5 text-purple-400" />
                    <div>
                      <div className="text-xs font-semibold flex items-center gap-1.5">
                        System Administrator
                        {currentRole === 'ADMIN' && <CheckCircle className="w-3 h-3 text-purple-400" />}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Dr. H. Trivedi • Governance, audit logs, city config
                      </div>
                    </div>
                  </button>
                </div>

                <div className="pt-2 border-t border-slate-800 flex items-center justify-between px-2 text-[11px]">
                  <button
                    onClick={handleResetData}
                    className="text-slate-400 hover:text-amber-400 flex items-center gap-1 transition"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset Seeds
                  </button>
                  <span className="text-slate-500">Vadodara, India</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
