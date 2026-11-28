import React, { useState } from 'react';
import { Project, Contractor, ExtensionRequest } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { apiStore } from '../../services/api';
import { DeadlineCheckModal } from './DeadlineCheckModal';
import { SubmitCompletionModal } from './SubmitCompletionModal';
import {
  HardHat,
  Clock,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Send,
  Building,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';

interface ContractorDashboardProps {
  projects: Project[];
  contractors: Contractor[];
  extensions: ExtensionRequest[];
  onRefreshData: () => void;
}

export const ContractorDashboard: React.FC<ContractorDashboardProps> = ({
  projects,
  contractors,
  extensions,
  onRefreshData,
}) => {
  const { currentUser } = useAuth();
  const [selectedProjectForDeadline, setSelectedProjectForDeadline] = useState<Project | null>(null);
  const [selectedProjectForCompletion, setSelectedProjectForCompletion] = useState<Project | null>(null);

  // Filter projects assigned to this contractor
  // If user has contractorId (e.g. cont-001 Gujarat InfraBuild) or show relevant
  const myContractor =
    contractors.find((c) => c.id === currentUser.contractorId) ||
    contractors[0];

  const myProjects = projects.filter(
    (p) => p.assignedContractorId === myContractor?.id || !p.assignedContractorId
  );

  const today = new Date();

  const getDaysRemaining = (deadlineStr: string) => {
    const deadline = new Date(deadlineStr);
    const diffTime = deadline.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const perf = myContractor ? apiStore.getContractorPerformance(myContractor.id) : null;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-950 text-slate-100 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              Contractor Project Portal
            </h1>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold">
              {myContractor?.companyName || 'Gujarat InfraBuild Pvt Ltd'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Registered Lead: {currentUser.name} • Vadodara Civic Works Division
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 px-4 py-2 rounded-2xl flex items-center gap-3">
          <div>
            <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Registration ID</span>
            <span className="text-xs font-mono font-bold text-amber-300">{myContractor?.registrationId}</span>
          </div>
          <div className="h-6 w-px bg-slate-800"></div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Reliability Score</span>
            <span className="text-xs font-bold text-emerald-400">★ {perf ? perf.reliabilityScore : myContractor?.ratingScore} / 5.0</span>
          </div>
        </div>
      </div>

      {/* Dynamic Contractor Performance Metric Cards (Phase 5 Foundation) */}
      {perf && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-slate-900 border border-slate-800 p-3 rounded-2xl">
            <span className="text-[10px] text-slate-400 block font-medium">Assigned Works</span>
            <span className="text-xl font-black text-white mt-0.5 block">{perf.totalProjects}</span>
            <span className="text-[10px] text-slate-500">{perf.activeProjects} active</span>
          </div>
          <div className="bg-slate-900 border border-slate-800 p-3 rounded-2xl">
            <span className="text-[10px] text-emerald-400 block font-medium">On-Time Completion</span>
            <span className="text-xl font-black text-emerald-300 mt-0.5 block">{perf.onTimeCompletionRate}%</span>
            <span className="text-[10px] text-emerald-500">{perf.onTimeProjects} on schedule</span>
          </div>
          <div className="bg-slate-900 border border-slate-800 p-3 rounded-2xl">
            <span className="text-[10px] text-amber-400 block font-medium">Avg Delay (Days)</span>
            <span className="text-xl font-black text-amber-300 mt-0.5 block">{perf.averageDelayDays}d</span>
            <span className="text-[10px] text-amber-500">{perf.delayedProjects} delayed</span>
          </div>
          <div className="bg-slate-900 border border-slate-800 p-3 rounded-2xl">
            <span className="text-[10px] text-sky-400 block font-medium">Fastest Completion</span>
            <span className="text-xl font-black text-sky-300 mt-0.5 block">{perf.fastestCompletionDays ? `${perf.fastestCompletionDays}d` : '-'}</span>
            <span className="text-[10px] text-sky-500">Duration</span>
          </div>
          <div className="bg-slate-900 border border-slate-800 p-3 rounded-2xl">
            <span className="text-[10px] text-purple-400 block font-medium">Extension Count</span>
            <span className="text-xl font-black text-purple-300 mt-0.5 block">{perf.extensionCount}</span>
            <span className="text-[10px] text-purple-500">Formal requests</span>
          </div>
          <div className="bg-slate-900 border border-slate-800 p-3 rounded-2xl">
            <span className="text-[10px] text-rose-400 block font-medium">Post-Work Defects</span>
            <span className="text-xl font-black text-rose-300 mt-0.5 block">{perf.postCompletionDefectsCount + perf.roadDamageCasesCount}</span>
            <span className="text-[10px] text-rose-500">12-Mo Warranty</span>
          </div>
        </div>
      )}

      {/* 2-Day Deadline Verification Notice Banner */}
      <div className="bg-amber-950/20 border-2 border-amber-500/40 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 backdrop-blur-md">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              Mandatory 2-Day Deadline Verification Protocol
              <span className="text-[10px] font-mono px-2 py-0.2 rounded bg-amber-500 text-slate-950 font-bold uppercase">
                Contract Rule
              </span>
            </h3>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Exactly 2 days prior to scheduled completion, contractors must formally verify milestone delivery. If unexpected site hurdles require extension, a formal request must be submitted for Government approval.
            </p>
          </div>
        </div>
      </div>

      {/* Assigned Projects Grid */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <HardHat className="w-4 h-4 text-amber-400" />
          <span>My Assigned Projects ({myProjects.length})</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {myProjects.map((project) => {
            const currentDeadline = project.approvedEndDate || project.plannedEndDate;
            const daysLeft = getDaysRemaining(currentDeadline);
            const myExtension = extensions.find((e) => e.projectId === project.id);
            const isNearDeadline = daysLeft <= 2 && daysLeft >= -5;

            return (
              <div
                key={project.id}
                className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-4 sm:p-5 flex flex-col justify-between transition shadow-xl space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                        project.status === 'ONGOING'
                          ? 'bg-amber-500/20 text-amber-300'
                          : project.status === 'UPCOMING'
                          ? 'bg-sky-500/20 text-sky-300'
                          : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {project.status}
                    </span>

                    {project.status !== 'COMPLETED' && (
                      <span
                        className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded ${
                          daysLeft < 0
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            : daysLeft <= 2
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {daysLeft < 0
                          ? `${Math.abs(daysLeft)}d OVERDUE`
                          : `${daysLeft} days remaining`}
                      </span>
                    )}
                  </div>

                  <h3 className="font-bold text-white text-sm sm:text-base">
                    {project.projectName}
                  </h3>

                  <p className="text-xs text-amber-400 font-medium">
                    {project.affectedRoad}
                  </p>

                  <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                    {project.description}
                  </p>

                  <div className="p-3 bg-slate-950/70 rounded-xl border border-slate-800 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Planned Start:</span>
                      <span className="font-medium text-slate-200">{project.startDate}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Official Deadline:</span>
                      <span className="font-mono font-bold text-white">{project.plannedEndDate}</span>
                    </div>
                    {project.approvedEndDate && (
                      <div className="flex items-center justify-between pt-1 border-t border-slate-800">
                        <span className="text-amber-400 font-semibold text-[11px]">Approved Extension:</span>
                        <span className="font-mono font-bold text-amber-300">{project.approvedEndDate}</span>
                      </div>
                    )}
                  </div>

                  {/* Extension Status Badge if requested */}
                  {myExtension && (
                    <div className="text-[11px] p-2 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between">
                      <span className="text-slate-400">Extension Request:</span>
                      <span
                        className={`font-semibold px-1.5 py-0.2 rounded text-[10px] ${
                          myExtension.status === 'PENDING'
                            ? 'bg-amber-500/20 text-amber-300'
                            : myExtension.status === 'APPROVED'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {myExtension.status}
                      </span>
                    </div>
                  )}
                </div>

                {/* Actions */}
                {project.status !== 'COMPLETED' ? (
                  <div className="space-y-2 pt-2 border-t border-slate-800">
                    {/* 2-Day Milestone Verification Button */}
                    <button
                      onClick={() => setSelectedProjectForDeadline(project)}
                      className={`w-full py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                        isNearDeadline
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>
                        {isNearDeadline ? '⚠️ 2-Day Deadline Verification' : 'Verify Milestone Progress'}
                      </span>
                    </button>

                    <button
                      onClick={() => setSelectedProjectForCompletion(project)}
                      className="w-full py-2 px-3 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Submit Completion Notice</span>
                    </button>
                  </div>
                ) : (
                  <div className="pt-2 border-t border-slate-800 text-xs text-emerald-400 flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Project Certified & Completed</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Modals */}
      <DeadlineCheckModal
        project={selectedProjectForDeadline}
        isOpen={Boolean(selectedProjectForDeadline)}
        onClose={() => setSelectedProjectForDeadline(null)}
        onUpdated={() => {
          onRefreshData();
          setSelectedProjectForDeadline(null);
        }}
      />

      <SubmitCompletionModal
        project={selectedProjectForCompletion}
        isOpen={Boolean(selectedProjectForCompletion)}
        onClose={() => setSelectedProjectForCompletion(null)}
        onSubmitted={() => {
          onRefreshData();
          setSelectedProjectForCompletion(null);
        }}
      />
    </div>
  );
};
