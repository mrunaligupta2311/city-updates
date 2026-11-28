import React, { useState } from 'react';
import { Project, ExtensionRequest } from '../../types';
import { apiStore } from '../../services/api';
import { X, Clock, AlertTriangle, CheckCircle, Calendar, Send } from 'lucide-react';

interface DeadlineCheckModalProps {
  project: Project | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdated: () => void;
}

export const DeadlineCheckModal: React.FC<DeadlineCheckModalProps> = ({
  project,
  isOpen,
  onClose,
  onUpdated,
}) => {
  const [step, setStep] = useState<'ASK' | 'EXTENSION_FORM' | 'CONFIRMED'>('ASK');
  const [proposedDate, setProposedDate] = useState('');
  const [reason, setReason] = useState<ExtensionRequest['reason']>('UTILITY_CONFLICT');
  const [reasonDetails, setReasonDetails] = useState('');

  if (!isOpen || !project) return null;

  const currentDeadline = project.approvedEndDate || project.plannedEndDate;

  const handleYes = () => {
    setStep('CONFIRMED');
    setTimeout(() => {
      onUpdated();
      onClose();
      setStep('ASK');
    }, 1500);
  };

  const handleNo = () => {
    setStep('EXTENSION_FORM');
  };

  const handleSubmitExtension = (e: React.FormEvent) => {
    e.preventDefault();
    if (!proposedDate || !reasonDetails.trim()) {
      alert('Please specify the proposed target date and detailed explanation.');
      return;
    }

    apiStore.requestExtension({
      projectId: project.id,
      proposedDeadline: proposedDate,
      reason,
      reasonDetails,
      evidenceUrl: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=600&q=80',
    });

    onUpdated();
    alert('Extension request submitted to Government Engineers for formal approval!');
    onClose();
    setStep('ASK');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">
                2-Day Deadline Verification Workflow
              </h2>
              <p className="text-xs text-slate-400">
                Mandatory milestone check under Gujarat civic roadwork guidelines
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

        {/* Step 1: Prompt Question */}
        {step === 'ASK' && (
          <div className="p-5 sm:p-6 space-y-5 text-center">
            <div className="p-4 bg-slate-950/70 rounded-2xl border border-slate-800 text-left space-y-1">
              <h3 className="font-bold text-white text-sm">{project.projectName}</h3>
              <p className="text-xs text-amber-400">{project.affectedRoad}</p>
              <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-800">
                <span>Current Scheduled Deadline:</span>
                <span className="font-mono font-bold text-white text-sm">
                  {currentDeadline}
                </span>
              </div>
            </div>

            <div className="space-y-2 py-2">
              <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto animate-bounce" />
              <h4 className="text-base font-black text-white">
                Will this project be completed by the scheduled deadline?
              </h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                Your response is logged in the civic audit ledger. If NO, a formal extension proposal must be submitted for municipal review.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={handleYes}
                className="py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-sm transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20"
              >
                <CheckCircle className="w-4 h-4" />
                <span>YES, On Schedule</span>
              </button>

              <button
                onClick={handleNo}
                className="py-3 px-4 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/40 font-bold rounded-xl text-sm transition flex items-center justify-center gap-2"
              >
                <span>NO, Request Extension</span>
              </button>
            </div>
          </div>
        )}

        {/* Step 1b: Confirmed timely */}
        {step === 'CONFIRMED' && (
          <div className="p-8 text-center space-y-3">
            <CheckCircle className="w-12 h-12 text-emerald-400 mx-auto" />
            <h3 className="text-lg font-bold text-white">
              Deadline Confirmed On Schedule!
            </h3>
            <p className="text-xs text-slate-400">
              Timely milestone verification logged in project audit records.
            </p>
          </div>
        )}

        {/* Step 2: Extension Form */}
        {step === 'EXTENSION_FORM' && (
          <form onSubmit={handleSubmitExtension} className="p-4 sm:p-5 space-y-4 text-xs">
            <div className="p-3 bg-amber-950/20 rounded-xl border border-amber-500/30 text-amber-300 text-xs">
              <strong>Notice:</strong> Submitting an extension does NOT directly change the deadline. It routes to the Executive Engineer for review and formal approval.
            </div>

            <div className="space-y-1">
              <label className="text-slate-300 font-semibold">
                Proposed Revised Completion Date *
              </label>
              <input
                type="date"
                required
                value={proposedDate}
                onChange={(e) => setProposedDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-slate-300 font-semibold">
                Official Delay Reason Category *
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
              >
                <option value="WEATHER_MONSOON">Severe Weather / Monsoon Flooding</option>
                <option value="UTILITY_CONFLICT">Utility Conflict (MGVCL / Water / Gas)</option>
                <option value="MATERIAL_SHORTAGE">Material Shortage / Supply Chain</option>
                <option value="SITE_OBSTRUCTION">Site Obstruction / Encroachment</option>
                <option value="POLICE_NOC_DELAY">Traffic Police Night NOC Delay</option>
                <option value="DESIGN_REVISION">Structural Design Revision</option>
                <option value="OTHER">Other Contractual Cause</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-slate-300 font-semibold">
                Detailed Technical Justification *
              </label>
              <textarea
                rows={3}
                required
                value={reasonDetails}
                onChange={(e) => setReasonDetails(e.target.value)}
                placeholder="Explain the specific roadblock encountered on-site and mitigating action plan..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="p-4 border-t border-slate-800 flex items-center justify-between gap-2 pt-4">
              <button
                type="button"
                onClick={() => setStep('ASK')}
                className="px-4 py-2 border border-slate-700 hover:bg-slate-800 text-slate-300 rounded-xl"
              >
                Back
              </button>

              <button
                type="submit"
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl flex items-center gap-1.5 shadow-md shadow-amber-500/20"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit to Government for Review</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
