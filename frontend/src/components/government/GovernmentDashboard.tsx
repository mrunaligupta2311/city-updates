import React, { useState } from 'react';
import {
  Project,
  Contractor,
  ExtensionRequest,
  InspectionRecord,
  RoadDamage,
  AuditLog,
  ProjectStatus,
} from '../../types';
import { apiStore } from '../../services/api';
import { CreateProjectModal } from './CreateProjectModal';
import { ExtensionReviewModal } from './ExtensionReviewModal';
import {
  Building,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileText,
  Plus,
  ShieldCheck,
  Calendar,
  Layers,
  Sparkles,
  BarChart2,
  History,
  HardHat,
  Search,
  Check,
  ExternalLink,
  ChevronRight,
  Filter
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

interface GovernmentDashboardProps {
  projects: Project[];
  contractors: Contractor[];
  extensions: ExtensionRequest[];
  inspections: InspectionRecord[];
  roadDamages: RoadDamage[];
  auditLogs: AuditLog[];
  onRefreshData: () => void;
  onSelectProjectOnMap?: (project: Project) => void;
}

export const GovernmentDashboard: React.FC<GovernmentDashboardProps> = ({
  projects,
  contractors,
  extensions,
  inspections,
  roadDamages,
  auditLogs,
  onRefreshData,
  onSelectProjectOnMap,
}) => {
  const [activeTab, setActiveTab] = useState<
    'PROJECTS' | 'EXTENSIONS' | 'COMPLETION' | 'QUALITY' | 'DAMAGES' | 'ANALYTICS' | 'AUDIT'
  >('PROJECTS');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedExtension, setSelectedExtension] = useState<ExtensionRequest | null>(null);
  const [projectSearch, setProjectSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ProjectStatus>('ALL');

  // New Inspection Form state
  const [inspProjectId, setInspProjectId] = useState(projects[0]?.id || '');
  const [inspMonth, setInspMonth] = useState(1);
  const [inspCondition, setInspCondition] = useState<InspectionRecord['condition']>('GOOD');
  const [inspIssueDetected, setInspIssueDetected] = useState(false);
  const [inspIssueType, setInspIssueType] = useState<InspectionRecord['issueType']>('NONE');
  const [inspRemarks, setInspRemarks] = useState('');

  // Calculate KPIs
  const totalCount = projects.length;
  const upcomingCount = projects.filter((p) => p.status === 'UPCOMING').length;
  const ongoingCount = projects.filter((p) => p.status === 'ONGOING').length;
  const completedCount = projects.filter((p) => p.status === 'COMPLETED').length;
  const pendingExtensions = extensions.filter((e) => e.status === 'PENDING').length;
  const activeDamages = roadDamages.filter((d) => d.status !== 'RESOLVED').length;

  // Delayed projects calculation
  const todayStr = new Date().toISOString().split('T')[0];
  const delayedCount = projects.filter((p) => {
    if (p.status === 'COMPLETED') return false;
    const target = p.approvedEndDate || p.plannedEndDate;
    return target < todayStr;
  }).length;

  const handleVerifyProject = (id: string) => {
    apiStore.verifyProject(id);
    onRefreshData();
  };

  const handleVerifyCompletion = (id: string) => {
    apiStore.verifyCompletion(id);
    onRefreshData();
  };

  const handleCreateInspection = (e: React.FormEvent) => {
    e.preventDefault();
    const proj = projects.find((p) => p.id === inspProjectId);
    if (!proj) return;

    apiStore.addInspection({
      projectId: proj.id,
      projectName: proj.projectName,
      inspectionMonth: Number(inspMonth),
      inspectionDate: new Date().toISOString().split('T')[0],
      photoUrl: 'https://images.unsplash.com/photo-1545459720-aac8509eb02c?auto=format&fit=crop&w=600&q=80',
      condition: inspCondition,
      issueDetected: inspIssueDetected,
      issueType: inspIssueDetected ? inspIssueType : 'NONE',
      remarks: inspRemarks || 'Routine post-construction road quality audit.',
      inspectorName: 'K. B. Shah (Executive Engineer)',
      location: proj.centerLocation,
    });

    setInspRemarks('');
    setInspIssueDetected(false);
    onRefreshData();
    alert(`Inspection logged for Month ${inspMonth}!`);
  };

  // Analytics Data preparation
  const statusPieData = [
    { name: 'Ongoing', value: ongoingCount, color: '#f59e0b' },
    { name: 'Upcoming', value: upcomingCount, color: '#38bdf8' },
    { name: 'Completed', value: completedCount, color: '#10b981' },
    { name: 'Delayed', value: delayedCount, color: '#f43f5e' },
  ];

  const contractorChartData = contractors.map((c) => {
    const perf = apiStore.getContractorPerformance(c.id);
    return {
      name: c.companyName.split(' ')[0],
      active: perf.activeProjects,
      completed: perf.completedProjects,
      avgDelay: perf.averageDelayDays,
      onTimeRate: perf.onTimeCompletionRate,
      reliabilityScore: perf.reliabilityScore,
    };
  });

  const filteredProjects = projects.filter((p) => {
    const matchesSearch =
      p.projectName.toLowerCase().includes(projectSearch.toLowerCase()) ||
      p.affectedRoad.toLowerCase().includes(projectSearch.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-950 text-slate-100 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              Vadodara Municipal Infrastructure Console
            </h1>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-400 border border-sky-500/30 font-semibold">
              VMC Official
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Government administrative console for verified roadworks, contractor extensions, and quality monitoring.
          </p>
        </div>

        <button
          onClick={() => setIsCreateOpen(true)}
          className="self-start sm:self-auto px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs sm:text-sm flex items-center gap-2 transition shadow-lg shadow-amber-500/20"
        >
          <Plus className="w-4 h-4" />
          <span>New Verified Project</span>
        </button>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl">
          <span className="text-[11px] text-slate-400 block font-medium">Total Registered</span>
          <span className="text-2xl font-black text-white mt-1 block">{totalCount}</span>
          <span className="text-[10px] text-slate-500 mt-1 block">Vadodara Corridor</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl">
          <span className="text-[11px] text-sky-400 block font-medium">Upcoming (Starts soon)</span>
          <span className="text-2xl font-black text-sky-300 mt-1 block">{upcomingCount}</span>
          <span className="text-[10px] text-sky-500 mt-1 block">2-Day alerts active</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl">
          <span className="text-[11px] text-amber-400 block font-medium">Active Works</span>
          <span className="text-2xl font-black text-amber-300 mt-1 block">{ongoingCount}</span>
          <span className="text-[10px] text-amber-500 mt-1 block">Under execution</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl">
          <span className="text-[11px] text-emerald-400 block font-medium">Completed & Restored</span>
          <span className="text-2xl font-black text-emerald-300 mt-1 block">{completedCount}</span>
          <span className="text-[10px] text-emerald-500 mt-1 block">12-Mo Quality tracking</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl">
          <span className="text-[11px] text-rose-400 block font-medium">Delayed Past Target</span>
          <span className="text-2xl font-black text-rose-300 mt-1 block">{delayedCount}</span>
          <span className="text-[10px] text-rose-500 mt-1 block">Contractual audit</span>
        </div>

        <div
          onClick={() => setActiveTab('EXTENSIONS')}
          className="bg-slate-900 border border-amber-500/40 p-3.5 rounded-2xl cursor-pointer hover:border-amber-400 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-amber-300 block font-bold">Extension Desk</span>
            {pendingExtensions > 0 && (
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
            )}
          </div>
          <span className="text-2xl font-black text-amber-200 mt-1 block">{pendingExtensions}</span>
          <span className="text-[10px] text-amber-400 underline mt-1 block">Review requests</span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-slate-800 flex items-center gap-1 sm:gap-2 overflow-x-auto pb-1 text-xs">
        <button
          onClick={() => setActiveTab('PROJECTS')}
          className={`px-3 sm:px-4 py-2 rounded-xl font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'PROJECTS'
              ? 'bg-amber-500 text-slate-950'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Projects ({projects.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('EXTENSIONS')}
          className={`px-3 sm:px-4 py-2 rounded-xl font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'EXTENSIONS'
              ? 'bg-amber-500 text-slate-950'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Extension Reviews</span>
          {pendingExtensions > 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px]">
              {pendingExtensions}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('COMPLETION')}
          className={`px-3 sm:px-4 py-2 rounded-xl font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'COMPLETION'
              ? 'bg-amber-500 text-slate-950'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Completion Verification</span>
        </button>

        <button
          onClick={() => setActiveTab('QUALITY')}
          className={`px-3 sm:px-4 py-2 rounded-xl font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'QUALITY'
              ? 'bg-amber-500 text-slate-950'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>12-Month Road Quality</span>
        </button>

        <button
          onClick={() => setActiveTab('DAMAGES')}
          className={`px-3 sm:px-4 py-2 rounded-xl font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'DAMAGES'
              ? 'bg-amber-500 text-slate-950'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          <span>Road Damage Incidents ({activeDamages})</span>
        </button>

        <button
          onClick={() => setActiveTab('ANALYTICS')}
          className={`px-3 sm:px-4 py-2 rounded-xl font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'ANALYTICS'
              ? 'bg-amber-500 text-slate-950'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <BarChart2 className="w-4 h-4" />
          <span>Analytics</span>
        </button>

        <button
          onClick={() => setActiveTab('AUDIT')}
          className={`px-3 sm:px-4 py-2 rounded-xl font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'AUDIT'
              ? 'bg-amber-500 text-slate-950'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Audit Logs ({auditLogs.length})</span>
        </button>
      </div>

      {/* Tab 1: Projects Management Table */}
      {activeTab === 'PROJECTS' && (
        <div className="space-y-4">
          {/* Search & Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-2xl border border-slate-800">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={projectSearch}
                onChange={(e) => setProjectSearch(e.target.value)}
                placeholder="Search road or project title..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <Filter className="w-3 h-3" /> Status:
              </span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
              >
                <option value="ALL">All Statuses</option>
                <option value="UPCOMING">Upcoming</option>
                <option value="ONGOING">Ongoing</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="p-3.5">Project & Road</th>
                    <th className="p-3.5">Type & Dept</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Original Deadline</th>
                    <th className="p-3.5">Approved Revised</th>
                    <th className="p-3.5">Contractor</th>
                    <th className="p-3.5">Verification</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {filteredProjects.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-800/40 transition">
                      <td className="p-3.5">
                        <span className="font-bold text-white block text-xs">
                          {p.projectName}
                        </span>
                        <span className="text-[11px] text-amber-400 flex items-center gap-1 mt-0.5">
                          {p.affectedRoad}
                        </span>
                      </td>

                      <td className="p-3.5">
                        <span className="text-slate-300 block font-medium">
                          {p.projectType.replace(/_/g, ' ')}
                        </span>
                        <span className="text-[10px] text-slate-500 block truncate max-w-[160px]">
                          {p.department}
                        </span>
                      </td>

                      <td className="p-3.5">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            p.status === 'ONGOING'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              : p.status === 'UPCOMING'
                              ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                              : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>

                      <td className="p-3.5">
                        <span className="font-mono text-slate-300 font-medium">
                          {p.plannedEndDate}
                        </span>
                      </td>

                      <td className="p-3.5">
                        {p.approvedEndDate ? (
                          <span className="font-mono text-amber-300 font-bold bg-amber-500/10 px-1.5 py-0.5 rounded">
                            {p.approvedEndDate}
                          </span>
                        ) : (
                          <span className="text-slate-500">-</span>
                        )}
                      </td>

                      <td className="p-3.5">
                        <span className="text-slate-300 block truncate max-w-[140px]">
                          {p.contractorName || 'Unassigned'}
                        </span>
                      </td>

                      <td className="p-3.5">
                        {p.isVerified ? (
                          <span className="inline-flex items-center gap-1 text-emerald-400 text-[11px] font-medium">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            Verified
                          </span>
                        ) : (
                          <button
                            onClick={() => handleVerifyProject(p.id)}
                            className="text-[11px] text-amber-400 hover:underline font-semibold"
                          >
                            Click to Verify
                          </button>
                        )}
                      </td>

                      <td className="p-3.5 text-right space-x-1">
                        {onSelectProjectOnMap && (
                          <button
                            onClick={() => onSelectProjectOnMap(p)}
                            title="Inspect geometry on live map"
                            className="p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-white"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Extension Requests Review Desk */}
      {activeTab === 'EXTENSIONS' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
            <h3 className="font-bold text-white text-sm">
              Contractor Extension Requests
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Strict Rule: Contractors can only propose revised deadlines. Government officer approval is required to update the approved deadline.
            </p>
          </div>

          <div className="space-y-3">
            {extensions.map((ext) => (
              <div
                key={ext.id}
                className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                        ext.status === 'PENDING'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : ext.status === 'APPROVED'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {ext.status}
                    </span>
                    <h4 className="font-bold text-white text-sm">{ext.projectName}</h4>
                  </div>

                  <p className="text-xs text-slate-300">
                    <strong className="text-slate-400">Contractor:</strong> {ext.contractorName} •{' '}
                    <strong className="text-slate-400">Reason:</strong>{' '}
                    <span className="text-amber-300 font-semibold">{ext.reason.replace(/_/g, ' ')}</span>
                  </p>

                  <p className="text-xs text-slate-400 italic bg-slate-950/60 p-2.5 rounded-xl border border-slate-800">
                    "{ext.reasonDetails}"
                  </p>

                  <div className="flex items-center gap-4 text-xs pt-1">
                    <span className="text-slate-400">
                      Original Deadline:{' '}
                      <strong className="text-white">{ext.currentDeadline}</strong>
                    </span>
                    <span className="text-amber-400">
                      Proposed Revision:{' '}
                      <strong className="text-amber-300">{ext.proposedDeadline}</strong>
                    </span>
                    <span className="text-slate-500 text-[11px]">
                      Submitted: {new Date(ext.requestedAt).toLocaleDateString()}
                    </span>
                  </div>

                  {ext.reviewerRemarks && (
                    <div className="text-[11px] text-sky-300 bg-sky-950/30 p-2 rounded-lg border border-sky-500/20">
                      <strong>Reviewer decision:</strong> {ext.reviewerRemarks} (by {ext.reviewedBy})
                    </div>
                  )}
                </div>

                {ext.status === 'PENDING' && (
                  <button
                    onClick={() => setSelectedExtension(ext)}
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition shadow-md shadow-amber-500/20 self-start md:self-center shrink-0"
                  >
                    Decide / Review
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Completion Verification */}
      {activeTab === 'COMPLETION' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
            <h3 className="font-bold text-white text-sm">
              Project Physical Completion Verification
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Workflow: Contractor completes site ➔ Government inspector conducts site audit ➔ Mark COMPLETED and initiate 12-month quality monitoring ledger.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projects
              .filter((p) => p.status === 'ONGOING')
              .map((p) => (
                <div
                  key={p.id}
                  className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-white text-sm">{p.projectName}</h4>
                      <p className="text-xs text-amber-400">{p.affectedRoad}</p>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                      ACTIVE
                    </span>
                  </div>

                  <div className="text-xs text-slate-300 space-y-1">
                    <div>
                      <span className="text-slate-400">Contractor:</span>{' '}
                      {p.contractorName || 'Assigned Lead'}
                    </div>
                    <div>
                      <span className="text-slate-400">Scheduled Target:</span>{' '}
                      {p.approvedEndDate || p.plannedEndDate}
                    </div>
                  </div>

                  <button
                    onClick={() => handleVerifyCompletion(p.id)}
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition shadow-md shadow-emerald-600/20"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Verify & Mark Officially Completed</span>
                  </button>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Tab 4: 12-Month Road Quality Monitoring */}
      {activeTab === 'QUALITY' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Log new inspection */}
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4 lg:col-span-1">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span>Log Post-Completion Inspection</span>
            </h3>
            <p className="text-xs text-slate-400">
              Track road durability from Month 0 (handover) through Month 12 under civic warranty.
            </p>

            <form onSubmit={handleCreateInspection} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="text-slate-400 font-medium">Select Completed Project</label>
                <select
                  value={inspProjectId}
                  onChange={(e) => setInspProjectId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.projectName} ({p.status})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-slate-400 font-medium">Inspection Month</label>
                  <select
                    value={inspMonth}
                    onChange={(e) => setInspMonth(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  >
                    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => (
                      <option key={m} value={m}>
                        {m === 0 ? 'Month 0 (Handover)' : `Month ${m}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-400 font-medium">Condition Score</label>
                  <select
                    value={inspCondition}
                    onChange={(e) => setInspCondition(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  >
                    <option value="EXCELLENT">Excellent</option>
                    <option value="GOOD">Good</option>
                    <option value="FAIR">Fair</option>
                    <option value="POOR">Poor</option>
                    <option value="CRITICAL">Critical</option>
                  </select>
                </div>
              </div>

              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={inspIssueDetected}
                    onChange={(e) => setInspIssueDetected(e.target.checked)}
                    className="rounded text-amber-500 focus:ring-0"
                  />
                  <span className="font-semibold text-white">Structural Defect Detected</span>
                </label>

                {inspIssueDetected && (
                  <select
                    value={inspIssueType}
                    onChange={(e) => setInspIssueType(e.target.value as any)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white"
                  >
                    <option value="POTHOLE">Pothole Formation</option>
                    <option value="CRACK">Longitudinal / Thermal Crack</option>
                    <option value="WATER_LOGGING">Water Logging</option>
                    <option value="EROSION">Surface Erosion</option>
                  </select>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 font-medium">Auditor Remarks</label>
                <textarea
                  rows={2}
                  value={inspRemarks}
                  onChange={(e) => setInspRemarks(e.target.value)}
                  placeholder="e.g. Surface texture intact. Drainage chambers free flowing."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl transition shadow-md shadow-amber-500/20"
              >
                Log Quality Inspection
              </button>
            </form>
          </div>

          {/* Right: Inspection Ledger */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-bold text-white text-sm">
              Vadodara Road Quality Ledger (12-Month Audits)
            </h3>

            <div className="space-y-3 max-h-[600px] overflow-y-auto">
              {inspections.map((insp) => (
                <div
                  key={insp.id}
                  className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex flex-col sm:flex-row gap-4 text-xs"
                >
                  <img
                    src={insp.photoUrl}
                    alt={insp.projectName}
                    className="w-full sm:w-32 h-24 object-cover rounded-xl border border-slate-800 shrink-0"
                  />

                  <div className="space-y-1 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white text-sm">
                        {insp.projectName}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-amber-300">
                        {insp.inspectionMonth === 0
                          ? 'Month 0 (Handover)'
                          : `Month ${insp.inspectionMonth}`}
                      </span>
                    </div>

                    <p className="text-slate-300 leading-relaxed">{insp.remarks}</p>

                    <div className="flex items-center gap-3 pt-2 text-[11px] text-slate-400">
                      <span>Condition: <strong className="text-emerald-400">{insp.condition}</strong></span>
                      <span>Auditor: {insp.inspectorName}</span>
                      <span>Date: {insp.inspectionDate}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Road Damage Incidents */}
      {activeTab === 'DAMAGES' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
            <h3 className="font-bold text-white text-sm">
              Active Road Damage Registry
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Damaged road sections detected via civic inspection or citizen reporting. High severity items appear on the public map.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {roadDamages.map((dmg) => (
              <div
                key={dmg.id}
                className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex gap-3 text-xs"
              >
                <img
                  src={dmg.photoUrl}
                  alt={dmg.damageType}
                  className="w-28 h-28 object-cover rounded-xl border border-slate-800 shrink-0"
                />

                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-sm">
                      {dmg.damageType.replace(/_/g, ' ')}
                    </span>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                        dmg.status === 'RESOLVED'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {dmg.status}
                    </span>
                  </div>

                  <p className="text-amber-400 font-medium text-[11px]">{dmg.roadName}</p>
                  <p className="text-slate-300 text-[11px] leading-relaxed">{dmg.remarks}</p>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-[10px] text-slate-400">
                    <span>Severity: <strong className="text-rose-400">{dmg.severity}</strong></span>
                    {dmg.status !== 'RESOLVED' && (
                      <button
                        onClick={() => {
                          apiStore.updateRoadDamageStatus(dmg.id, 'RESOLVED', 'Patched and re-inspected.');
                          onRefreshData();
                        }}
                        className="text-emerald-400 hover:underline font-semibold"
                      >
                        Mark Repaired
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 6: Performance Analytics */}
      {activeTab === 'ANALYTICS' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Status Breakdown */}
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
              <h3 className="font-bold text-white text-sm">
                Vadodara Roadwork Status Breakdown
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusPieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label={({ name, value }) => `${name}: ${value}`}
                    >
                      {statusPieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Contractor Delay Performance */}
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
              <h3 className="font-bold text-white text-sm">
                Contractor Average Delay Index (Days)
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={contractorChartData}>
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="avgDelay" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 7: Immutable Audit History */}
      {activeTab === 'AUDIT' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
            <h3 className="font-bold text-white text-sm">
              Government Administrative Audit Ledger
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Immutable record of every verified creation, extension review, status modification, and inspector sign-off.
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="divide-y divide-slate-800 text-xs">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-3.5 hover:bg-slate-800/40 transition space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-800 text-amber-400 font-bold">
                      {log.action}
                    </span>
                    <span className="text-slate-500 text-[11px]">
                      {new Date(log.timestamp).toLocaleString()}
                    </span>
                  </div>

                  <p className="text-slate-200 font-medium">{log.summary}</p>

                  <div className="flex items-center gap-2 text-[10px] text-slate-400 pt-0.5">
                    <span>Officer: <strong className="text-slate-300">{log.userName}</strong></span>
                    <span>Role: <strong className="text-sky-400">{log.userRole}</strong></span>
                    <span>Entity ID: <code className="text-slate-500">{log.entityId}</code></span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <CreateProjectModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        contractors={contractors}
        onProjectCreated={() => {
          onRefreshData();
          setIsCreateOpen(false);
        }}
      />

      <ExtensionReviewModal
        request={selectedExtension}
        isOpen={Boolean(selectedExtension)}
        onClose={() => setSelectedExtension(null)}
        onReviewed={() => {
          onRefreshData();
          setSelectedExtension(null);
        }}
      />
    </div>
  );
};
