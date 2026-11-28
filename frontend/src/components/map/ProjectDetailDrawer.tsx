import React from 'react';
import { Project } from '../../types';
import {
  X,
  AlertTriangle,
  Calendar,
  Building,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  Compass,
  FileText,
  Clock,
  HardHat,
  ArrowRight,
  Sparkles
} from 'lucide-react';

interface ProjectDetailDrawerProps {
  project: Project | null;
  onClose: () => void;
  onSetAsRouteDestination?: (project: Project) => void;
}

export const ProjectDetailDrawer: React.FC<ProjectDetailDrawerProps> = ({
  project,
  onClose,
  onSetAsRouteDestination,
}) => {
  if (!project) return null;

  const getStatusBadge = () => {
    switch (project.status) {
      case 'UPCOMING':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-500/15 text-sky-400 border border-sky-500/30">
            <span className="w-2 h-2 rounded-full bg-sky-400"></span>
            UPCOMING ROADWORK
          </span>
        );
      case 'ONGOING':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 animate-pulse">
            <span className="w-2 h-2 rounded-full bg-amber-400"></span>
            ACTIVE CONSTRUCTION
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            <CheckCircle2 className="w-3.5 h-3.5" />
            WORK COMPLETED & RESTORED
          </span>
        );
    }
  };

  const getImpactBadge = () => {
    switch (project.trafficImpact) {
      case 'ROAD_CLOSED':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40">
            ⛔ ROAD CLOSED
          </span>
        );
      case 'HIGH':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30">
            ⚠️ HIGH TRAFFIC IMPACT
          </span>
        );
      case 'MEDIUM':
      case 'POSSIBLE':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">
            ⚡ POSSIBLE DELAYS
          </span>
        );
      case 'LOW':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-medium bg-blue-500/15 text-blue-300 border border-blue-500/30">
            ℹ️ MINOR CONGESTION
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded text-xs font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            ✅ NORMAL TRAFFIC FLOW
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-y-0 right-0 w-full sm:w-[480px] bg-slate-900 border-l border-slate-800 shadow-2xl z-50 flex flex-col transform transition-transform duration-300 ease-in-out">
      {/* Drawer Header */}
      <div className="p-4 sm:p-5 border-b border-slate-800 bg-slate-900/95 sticky top-0 flex items-start justify-between gap-3 backdrop-blur-sm">
        <div className="space-y-1.5 flex-1 pr-2">
          <div className="flex items-center gap-2 flex-wrap">
            {getStatusBadge()}
            {getImpactBadge()}
            {project.isDemoData && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                DEVELOPMENT / DEMO RECORD
              </span>
            )}
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
            {project.projectName}
          </h2>
          <p className="text-xs text-amber-400/90 font-medium flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 shrink-0" />
            <span>{project.affectedRoad}</span>
          </p>
        </div>

        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          aria-label="Close drawer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Drawer Body */}
      <div className="p-4 sm:p-5 space-y-5 overflow-y-auto flex-1 text-slate-200 text-sm">
        {/* Official Closure Banner - ONLY if officially confirmed */}
        {project.isOfficialClosureConfirmed && (
          <div className="bg-rose-950/40 border-2 border-rose-500/40 rounded-xl p-3.5 space-y-2">
            <div className="flex items-center gap-2 text-rose-300 font-bold text-xs uppercase tracking-wider">
              <AlertTriangle className="w-4 h-4 text-rose-400" />
              <span>Officially Confirmed Road Restriction</span>
            </div>
            <p className="text-xs text-rose-200">
              {project.closureDetails || 'Portion of this roadway is currently restricted per civic traffic gazette.'}
            </p>
          </div>
        )}

        {/* Official Diversion Advice if present */}
        {project.diversionRoute && (
          <div className="bg-sky-950/30 border border-sky-500/30 rounded-xl p-3.5 space-y-1">
            <div className="text-sky-300 font-semibold text-xs flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-sky-400" />
              <span>Recommended Alternate / Diversion Route</span>
            </div>
            <p className="text-xs text-slate-300">
              {project.diversionRoute}
            </p>
          </div>
        )}

        {/* Project Description */}
        <div className="space-y-1.5">
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Scope & Infrastructure Purpose
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed bg-slate-950/40 p-3 rounded-xl border border-slate-800/80">
            {project.description}
          </p>
        </div>

        {/* Timeline & Deadlines */}
        <div className="space-y-2.5 bg-slate-950/50 p-3.5 rounded-xl border border-slate-800">
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-amber-400" />
            <span>Timeline & Target Dates</span>
          </h3>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
              <span className="text-[11px] text-slate-400 block">Work Commenced</span>
              <span className="font-semibold text-white">{project.startDate}</span>
            </div>

            <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
              <span className="text-[11px] text-slate-400 block">Scheduled Target</span>
              <span className="font-semibold text-white">{project.plannedEndDate}</span>
            </div>

            {project.approvedEndDate && (
              <div className="col-span-2 bg-amber-950/20 p-2.5 rounded-lg border border-amber-500/30">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-amber-300 font-medium">
                    Approved Revised Deadline:
                  </span>
                  <span className="text-xs font-bold text-amber-200">
                    {project.approvedEndDate}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Revised by Government under formal contract extension workflow.
                </p>
              </div>
            )}

            {project.actualEndDate && (
              <div className="col-span-2 bg-emerald-950/20 p-2.5 rounded-lg border border-emerald-500/30">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-emerald-300 font-medium">
                    Actual Completion Date:
                  </span>
                  <span className="text-xs font-bold text-emerald-200">
                    {project.actualEndDate}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Department & Contractor Accountability */}
        <div className="space-y-2 bg-slate-950/50 p-3.5 rounded-xl border border-slate-800 text-xs">
          <div className="flex items-start gap-2.5">
            <Building className="w-4 h-4 text-sky-400 mt-0.5 shrink-0" />
            <div>
              <span className="text-[11px] text-slate-400 block">Responsible Department</span>
              <span className="font-medium text-slate-200">{project.department}</span>
            </div>
          </div>

          {project.contractorName && (
            <div className="flex items-start gap-2.5 pt-2 border-t border-slate-800/80">
              <HardHat className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
              <div>
                <span className="text-[11px] text-slate-400 block">Executing Contractor</span>
                <span className="font-medium text-slate-200">{project.contractorName}</span>
              </div>
            </div>
          )}
        </div>

        {/* Verification & Official Sources */}
        <div className="bg-slate-950/70 p-3.5 rounded-xl border border-slate-800 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-slate-400 flex items-center gap-1 font-semibold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Official Verification Status</span>
            </span>
            {project.isVerified ? (
              <span className="text-[11px] text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                Verified Civic Record
              </span>
            ) : (
              <span className="text-[11px] text-amber-400 font-medium">
                Under Verification
              </span>
            )}
          </div>

          <div className="space-y-1 pt-1 text-[11px]">
            <div className="flex items-start gap-1.5 text-slate-300">
              <FileText className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
              <span>
                <strong className="text-slate-400">Source Document:</strong>{' '}
                {project.sourceReference}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-slate-400">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              <span>
                Last verified: {new Date(project.lastVerifiedAt).toLocaleDateString()}
              </span>
            </div>

            {project.sourceUrl && (
              <a
                href={project.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300 font-medium pt-1"
              >
                <span>View Gazetted Document</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>

        {/* Post-Completion Quality & Monitoring if available */}
        {(project.beforePhotoUrl || project.completionPhotoUrl) && (
          <div className="space-y-2 bg-slate-950/40 p-3.5 rounded-xl border border-slate-800">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>Road Quality Audit Evidence</span>
            </h3>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              {project.beforePhotoUrl && (
                <div>
                  <span className="text-slate-400 block mb-1">Pre-Work Condition</span>
                  <img
                    src={project.beforePhotoUrl}
                    alt="Pre-work condition"
                    className="w-full h-24 object-cover rounded-lg border border-slate-800"
                  />
                </div>
              )}
              {project.completionPhotoUrl && (
                <div>
                  <span className="text-slate-400 block mb-1">Certified Handover</span>
                  <img
                    src={project.completionPhotoUrl}
                    alt="Handover condition"
                    className="w-full h-24 object-cover rounded-lg border border-slate-800"
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Drawer Footer Actions */}
      <div className="p-4 border-t border-slate-800 bg-slate-900/95 flex items-center justify-between gap-3">
        {onSetAsRouteDestination && (
          <button
            onClick={() => {
              onSetAsRouteDestination(project);
              onClose();
            }}
            className="flex-1 py-2 px-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-xs flex items-center justify-center gap-1.5 transition shadow-md shadow-amber-500/20"
          >
            <span>Navigate to Area</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          onClick={onClose}
          className="px-4 py-2 border border-slate-700 hover:bg-slate-800 text-slate-300 text-xs font-medium rounded-lg transition"
        >
          Close
        </button>
      </div>
    </div>
  );
};
