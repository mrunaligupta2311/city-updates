import React, { useState } from 'react';
import { ExtensionRequest } from '../../types';
import { apiStore } from '../../services/api';
import { X, Calendar, Check, Ban, Clock, HardHat, FileText, AlertCircle } from 'lucide-react';

interface ExtensionReviewModalProps {
  request: ExtensionRequest | null;
  isOpen: boolean;
  onClose: () => void;
  onReviewed: () => void;
}

export const ExtensionReviewModal: React.FC<ExtensionReviewModalProps> = ({
  request,
  isOpen,
  onClose,
  onReviewed,
}) => {
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !request) return null;

  const handleReview = (approved: boolean) => {
    if (!remarks.trim()) {
      alert('Please enter official review remarks before deciding.');
      return;
    }
    setIsSubmitting(true);
    apiStore.reviewExtension(request.id, approved, remarks);
    setIsSubmitting(false);
    onReviewed();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">
                Review Contractor Extension Request
              </h2>
              <p className="text-xs text-slate-400">
                Formal Government Decision under Municipal Tender Rules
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

        {/* Content */}
        <div className="p-4 sm:p-5 space-y-4 text-xs">
          <div className="p-3 bg-slate-950/70 rounded-xl border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white text-sm">
                {request.projectName}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 font-bold">
                {request.status}
              </span>
            </div>

            <div className="flex items-center gap-2 text-slate-400">
              <HardHat className="w-3.5 h-3.5 text-amber-400" />
              <span>Contractor: {request.contractorName}</span>
            </div>
          </div>

          {/* Timeline Comparison */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
              <span className="text-slate-400 block text-[11px]">Current Official Deadline</span>
              <span className="font-bold text-white text-sm mt-0.5 block">
                {request.currentDeadline}
              </span>
            </div>
            <div className="p-3 bg-amber-950/30 rounded-xl border border-amber-500/30">
              <span className="text-amber-400 block text-[11px]">Proposed Revised Target</span>
              <span className="font-bold text-amber-200 text-sm mt-0.5 block">
                {request.proposedDeadline}
              </span>
            </div>
          </div>

          {/* Justification & Cause */}
          <div className="space-y-1.5">
            <label className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
              Contractor Justification Category
            </label>
            <div className="p-2.5 bg-slate-950/80 rounded-xl border border-slate-800 text-amber-300 font-semibold">
              {request.reason.replace(/_/g, ' ')}
            </div>
            <p className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 text-slate-300 leading-relaxed text-xs">
              {request.reasonDetails}
            </p>
          </div>

          {/* Decision Remarks */}
          <div className="space-y-1.5">
            <label className="text-slate-300 font-semibold text-xs flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-sky-400" />
              <span>Government Reviewer Remarks & Contract Clause *</span>
            </label>
            <textarea
              rows={3}
              required
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Joint inspection verified utility conflict with MGVCL power lines. Approved 10 days under contract clause 14.2."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="p-3 bg-blue-950/20 border border-blue-500/20 rounded-xl text-[11px] text-blue-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <span>
              <strong>Audit Integrity:</strong> Original planned deadline ({request.currentDeadline}) will remain preserved in historical records. Approving will populate approvedEndDate and generate an advance update notice for affected citizens.
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-700 hover:bg-slate-800 text-slate-300 rounded-xl text-xs transition"
          >
            Cancel
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleReview(false)}
              className="px-3.5 py-2 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/40 font-semibold rounded-xl text-xs flex items-center gap-1.5 transition"
            >
              <Ban className="w-3.5 h-3.5" />
              <span>Reject Request</span>
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleReview(true)}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition shadow-md shadow-emerald-600/20"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Approve Extension</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
