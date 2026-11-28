import React from 'react';
import { User, Contractor, AuditLog } from '../../types';
import { Shield, Users, Building, Settings, CheckCircle2, MapPin } from 'lucide-react';

interface AdminViewProps {
  users: User[];
  contractors: Contractor[];
  auditLogs: AuditLog[];
}

export const AdminView: React.FC<AdminViewProps> = ({
  users,
  contractors,
  auditLogs,
}) => {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-950 text-slate-100 p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="flex items-center gap-2">
        <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center">
          <Shield className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
            System Administration & Platform Governance
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            RBAC permissions, contractor credentials, and multi-city expansion configuration
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* User Directory */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
          <h3 className="font-bold text-white text-sm flex items-center gap-2">
            <Users className="w-4 h-4 text-sky-400" />
            <span>Authorized User Accounts ({users.length})</span>
          </h3>

          <div className="divide-y divide-slate-800 text-xs">
            {users.map((u) => (
              <div key={u.id} className="py-2.5 flex items-center justify-between">
                <div>
                  <span className="font-bold text-white block">{u.name}</span>
                  <span className="text-[11px] text-slate-400">{u.email}</span>
                </div>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                    u.role === 'ADMIN'
                      ? 'bg-purple-500/20 text-purple-300'
                      : u.role === 'GOVERNMENT'
                      ? 'bg-sky-500/20 text-sky-300'
                      : u.role === 'CONTRACTOR'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-emerald-500/20 text-emerald-300'
                  }`}
                >
                  {u.role}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* City Configuration & Multi-tenancy */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
          <h3 className="font-bold text-white text-sm flex items-center gap-2">
            <Settings className="w-4 h-4 text-amber-400" />
            <span>Civic Spatial Settings & Multi-City Engine</span>
          </h3>

          <div className="space-y-3 text-xs">
            <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 space-y-1">
              <span className="text-slate-400 block text-[11px]">Primary Active City</span>
              <span className="font-bold text-white text-sm flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-400" />
                Vadodara, Gujarat, India (SRID 4326 PostGIS)
              </span>
              <p className="text-[10px] text-slate-500 mt-0.5">
                Database schema is fully tenant-isolated; ready for expansion to Ahmedabad, Surat, and Rajkot.
              </p>
            </div>

            <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 space-y-1">
              <span className="text-slate-400 block text-[11px]">Route Impact Buffer</span>
              <span className="font-bold text-white text-sm">300 meters</span>
              <p className="text-[10px] text-slate-500">
                Spatial threshold for checking if roadworks intersect citizen commute polylines.
              </p>
            </div>

            <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 space-y-1">
              <span className="text-slate-400 block text-[11px]">Advance Alert Threshold</span>
              <span className="font-bold text-white text-sm">2 Calendar Days (48 Hours)</span>
              <p className="text-[10px] text-slate-500">
                Automated notification trigger for both citizens (start alerts) and contractors (deadline verification).
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
