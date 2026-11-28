import React, { useState } from 'react';
import { Project } from '../../types';
import { apiStore } from '../../services/api';
import { X, CheckCircle2, Upload, Sparkles } from 'lucide-react';

interface SubmitCompletionModalProps {
  project: Project | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmitted: () => void;
}

export const SubmitCompletionModal: React.FC<SubmitCompletionModalProps> = ({
  project,
  isOpen,
  onClose,
  onSubmitted,
}) => {
  const [photoUrl, setPhotoUrl] = useState(
    'https://images.unsplash.com/photo-1545459720-aac8509eb02c?auto=format&fit=crop&w=600&q=80'
  );
  const [remarks, setRemarks] = useState('');

  if (!isOpen || !project) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    apiStore.submitCompletion(project.id, photoUrl);
    alert('Project completion certificate submitted! Awaiting Government site verification.');
    onSubmitted();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">
                Submit Project Completion
              </h2>
              <p className="text-xs text-slate-400">
                Notify Government Engineers for Final Site Verification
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 text-xs">
          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 space-y-1">
            <h4 className="font-bold text-white text-sm">{project.projectName}</h4>
            <p className="text-amber-400 text-xs">{project.affectedRoad}</p>
          </div>

          <div className="space-y-1">
            <label className="text-slate-300 font-semibold flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5 text-amber-400" />
              <span>Completion Evidence Photo URL *</span>
            </label>
            <input
              type="url"
              required
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs"
            />
            {photoUrl && (
              <img
                src={photoUrl}
                alt="Completion evidence"
                className="w-full h-32 object-cover rounded-xl mt-2 border border-slate-800"
              />
            )}
          </div>

          <div className="space-y-1">
            <label className="text-slate-300 font-semibold">
              Contractor Quality Signoff Remarks
            </label>
            <textarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Bitumen compaction tests passed; all barricades removed; roadway cleaned."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white text-xs"
            />
          </div>

          <div className="p-4 border-t border-slate-800 flex items-center justify-end gap-2 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-700 hover:bg-slate-800 text-slate-300 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-md shadow-emerald-600/20"
            >
              Submit Completion for Sign-off
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
