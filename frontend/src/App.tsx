/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import DownloadPage from './pages/DownloadPage';
import './pages/DownloadPage.css';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider, useNotifications } from './context/NotificationContext';
import { Navbar } from './components/common/Navbar';
import { CitizenView } from './components/citizen/CitizenView';
import { GovernmentDashboard } from './components/government/GovernmentDashboard';
import { ContractorDashboard } from './components/contractor/ContractorDashboard';
import { AdminView } from './components/admin/AdminView';
import { CitizenNotificationsModal } from './components/citizen/CitizenNotificationsModal';
import { apiStore, INITIAL_USERS } from './services/api';
import { Project, Contractor, ExtensionRequest, InspectionRecord, RoadDamage, AuditLog } from './types';

function MainApp() {
  const { currentRole } = useAuth();
  const [activeView, setActiveView] = useState<'MAP' | 'GOV_DASHBOARD' | 'CONTRACTOR_DASHBOARD' | 'ADMIN_DASHBOARD'>('MAP');
  const [isNotifModalOpen, setIsNotifModalOpen] = useState(false);

  // Application Data States
  const [projects, setProjects] = useState<Project[]>([]);
  const [contractors, setContractors] = useState<Contractor[]>([]);
  const [extensions, setExtensions] = useState<ExtensionRequest[]>([]);
  const [inspections, setInspections] = useState<InspectionRecord[]>([]);
  const [roadDamages, setRoadDamages] = useState<RoadDamage[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  const refreshAllData = () => {
    setProjects(apiStore.getProjects());
    setContractors(apiStore.getContractors());
    setExtensions(apiStore.getExtensions());
    setInspections(apiStore.getInspections());
    setRoadDamages(apiStore.getRoadDamages());
    setAuditLogs(apiStore.getAuditLogs());
  };

  useEffect(() => {
    refreshAllData();
  }, []);

  // Sync default view when role switches
  useEffect(() => {
    if (currentRole === 'CITIZEN') setActiveView('MAP');
    else if (currentRole === 'GOVERNMENT') setActiveView('GOV_DASHBOARD');
    else if (currentRole === 'CONTRACTOR') setActiveView('CONTRACTOR_DASHBOARD');
    else if (currentRole === 'ADMIN') setActiveView('ADMIN_DASHBOARD');
  }, [currentRole]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Main Top Navigation */}
      <Navbar
        activeView={activeView}
        setActiveView={setActiveView}
        onOpenNotifications={() => setIsNotifModalOpen(true)}
      />

      {/* Main Content View Container */}
      <main className="flex-1 w-full overflow-hidden">
        {activeView === 'MAP' && (
          <CitizenView
            projects={projects}
            roadDamages={roadDamages}
          />
        )}

        {activeView === 'GOV_DASHBOARD' && (
          <GovernmentDashboard
            projects={projects}
            contractors={contractors}
            extensions={extensions}
            inspections={inspections}
            roadDamages={roadDamages}
            auditLogs={auditLogs}
            onRefreshData={refreshAllData}
            onSelectProjectOnMap={() => {
              setActiveView('MAP');
            }}
          />
        )}

        {activeView === 'CONTRACTOR_DASHBOARD' && (
          <ContractorDashboard
            projects={projects}
            contractors={contractors}
            extensions={extensions}
            onRefreshData={refreshAllData}
          />
        )}

        {activeView === 'ADMIN_DASHBOARD' && (
          <AdminView
            users={INITIAL_USERS}
            contractors={contractors}
            auditLogs={auditLogs}
          />
        )}
      </main>

      {/* Citizen Notification Modal */}
      <CitizenNotificationsModal
        isOpen={isNotifModalOpen}
        onClose={() => setIsNotifModalOpen(false)}
        onSelectProjectNotification={(projectId) => {
          setActiveView('MAP');
        }}
      />
    </div>
  );
}

export default function App() {
  if (window.location.pathname === '/download' || window.location.pathname === '/download/') {
    return <DownloadPage />;
  }

  return (
    <AuthProvider>
      <NotificationProvider>
        <MainApp />
      </NotificationProvider>
    </AuthProvider>
  );
}
