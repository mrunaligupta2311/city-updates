import React, { useState } from 'react';
import { useNotifications } from '../../context/NotificationContext';
import { AppNotification } from '../../types';
import {
  X,
  Bell,
  CheckCheck,
  AlertTriangle,   
  Calendar,
  Construction,
  CheckCircle2,
  Clock,
  Sparkles,
  MapPin
} from 'lucide-react';

interface CitizenNotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProjectNotification?: (projectId: string) => void;
}

export const CitizenNotificationsModal: React.FC<CitizenNotificationsModalProps> = ({
  isOpen,
  onClose,
  onSelectProjectNotification,
}) => {
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    trigger2DayAdvanceAlert,
  } = useNotifications();
  const [filter, setFilter] = useState<'ALL' | 'UNREAD'>('ALL');

  if (!isOpen) return null;

  const filtered =
    filter === 'UNREAD' ? notifications.filter((n) => !n.isRead) : notifications;

  const getIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'UPCOMING_START_2_DAYS':
        return <AlertTriangle className="w-4 h-4 text-amber-400" />;
      case 'COMPLETION_ANNOUNCED':
        return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      case 'OFFICIAL_DIVERSION':
        return <AlertTriangle className="w-4 h-4 text-rose-400" />;
      case 'REVISED_COMPLETION':
        return <Calendar className="w-4 h-4 text-sky-400" />;
      default:
        return <Construction className="w-4 h-4 text-amber-400" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                Citizen Roadwork Alerts
                {unreadCount > 0 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500 text-slate-950">
                    {unreadCount} new
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-400">
                Advance notices for Vadodara road network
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

        {/* Toolbar & Filters */}
        <div className="px-4 sm:px-5 py-2.5 bg-slate-950/40 border-b border-slate-800 flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setFilter('ALL')}
              className={`px-2.5 py-1 rounded-lg font-medium transition ${
                filter === 'ALL'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              onClick={() => setFilter('UNREAD')}
              className={`px-2.5 py-1 rounded-lg font-medium transition ${
                filter === 'UNREAD'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={trigger2DayAdvanceAlert}
              className="text-[11px] text-amber-400 hover:text-amber-300 flex items-center gap-1 font-medium transition"
            >
              <Sparkles className="w-3 h-3" />
              Simulate 2-Day Alert
            </button>

            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1 transition"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark all read
              </button>
            )}
          </div>
        </div>

        {/* Notifications List */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-3 flex-1">
          {filtered.length === 0 ? (
            <div className="text-center py-12 space-y-2 text-slate-500">
              <Bell className="w-8 h-8 mx-auto opacity-30" />
              <p className="text-xs">No notifications in this category.</p>
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  markAsRead(item.id);
                  if (item.projectId && onSelectProjectNotification) {
                    onSelectProjectNotification(item.projectId);
                    onClose();
                  }
                }}
                className={`p-3.5 rounded-2xl border text-xs transition cursor-pointer ${
                  item.isRead
                    ? 'bg-slate-950/40 border-slate-800/80 text-slate-300'
                    : 'bg-slate-900 border-amber-500/40 text-white shadow-md'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-slate-800">
                      {getIcon(item.type)}
                    </div>
                    <h3 className="font-bold text-white text-xs">
                      {item.title}
                    </h3>
                  </div>

                  {!item.isRead && (
                    <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0 mt-1.5"></span>
                  )}
                </div>

                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  {item.message}
                </p>

                <div className="flex items-center justify-between text-[10px] text-slate-400 mt-2.5 pt-2 border-t border-slate-800/60">
                  {item.targetArea && (
                    <span className="flex items-center gap-1 text-amber-400/80">
                      <MapPin className="w-3 h-3" />
                      {item.targetArea}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(item.sentAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60 text-center text-[11px] text-slate-400">
          Powered by City Updates Vadodara Spatial Alert Engine (PostGIS Buffer)
        </div>
      </div>
    </div>
  );
};
