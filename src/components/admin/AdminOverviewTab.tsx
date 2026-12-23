import React from 'react';
import { Award, CheckCircle2, Ticket, Users, XCircle, Clock } from 'lucide-react';
import type { AdminParticipantRow, AuditLogRecord, EventEdition } from '../../types/database';

interface AdminOverviewTabProps {
  event: EventEdition;
  participants: AdminParticipantRow[];
  auditLogs: AuditLogRecord[];
}

export const AdminOverviewTab: React.FC<AdminOverviewTabProps> = ({
  event,
  participants,
  auditLogs,
}) => {
  const total = participants.length;
  const confirmed = participants.filter((p) => p.status === 'confirmed').length;
  const pending = participants.filter((p) => p.status === 'pending').length;
  const cancelled = participants.filter((p) => p.status === 'cancelled').length;
  const checkedIn = participants.filter((p) => Boolean(p.checked_in_at)).length;
  const badges = participants.filter((p) => Boolean(p.badge_distributed_at)).length;
  const coupons = participants.filter((p) => Boolean(p.coupon_distributed_at)).length;

  const attendancePct = confirmed > 0 ? Math.round((checkedIn / confirmed) * 100) : 0;

  // Age group & locality breakdowns
  const ageCounts = new Map<string, number>();
  const localityCounts = new Map<string, number>();
  for (const p of participants) {
    if (p.status === 'cancelled') continue;
    const age = p.age_group || 'Unspecified';
    ageCounts.set(age, (ageCounts.get(age) ?? 0) + 1);
    const loc = p.locality?.trim() || 'Unspecified';
    localityCounts.set(loc, (localityCounts.get(loc) ?? 0) + 1);
  }

  const topLocalities = [...localityCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#E87524]">
            Selected Edition Overview
          </p>
          <h2 className="text-xl font-bold text-[#650E1B]">
            {event.title_en} ({event.edition_label_en})
          </h2>
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <span className="px-2.5 py-1 bg-stone-100 border border-stone-300 text-stone-700">
            Reg: {event.registration_status.toUpperCase()}
          </span>
          <span
            className={`px-2.5 py-1 border ${
              event.is_published
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}
          >
            {event.is_published ? 'PUBLISHED' : 'DRAFT'}
          </span>
          {event.is_archived && (
            <span className="px-2.5 py-1 bg-slate-100 border border-slate-300 text-slate-700">
              ARCHIVED
            </span>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {[
          { label: 'Total Registrations', value: total, icon: Users, color: 'text-[#650E1B]' },
          { label: 'Confirmed', value: confirmed, icon: CheckCircle2, color: 'text-emerald-700' },
          { label: 'Pending', value: pending, icon: Clock, color: 'text-amber-700' },
          { label: 'Cancelled', value: cancelled, icon: XCircle, color: 'text-red-700' },
          { label: `Checked In (${attendancePct}%)`, value: checkedIn, icon: Users, color: 'text-indigo-700' },
          { label: 'Badges / Coupons', value: `${badges} / ${coupons}`, icon: Award, color: 'text-[#E87524]' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white border border-stone-200 p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-stone-500">{card.label}</span>
                <Icon className={`h-4 w-4 ${card.color}`} aria-hidden="true" />
              </div>
              <div className={`text-2xl font-bold ${card.color}`}>{card.value}</div>
            </div>
          );
        })}
      </div>

      {/* Analytics & Recent Audit Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-stone-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-stone-800">Top Localities (Active Devotees)</h3>
            <Ticket className="h-4 w-4 text-stone-400" aria-hidden="true" />
          </div>
          {topLocalities.length === 0 ? (
            <p className="text-sm text-stone-500">No registration analytics data yet for this edition.</p>
          ) : (
            <div className="space-y-3">
              {topLocalities.map(([loc, count]) => {
                const widthPct = total > 0 ? Math.max(8, Math.round((count / total) * 100)) : 0;
                return (
                  <div key={loc}>
                    <div className="flex justify-between text-xs font-medium text-stone-700 mb-1">
                      <span>{loc}</span>
                      <span>{count}</span>
                    </div>
                    <div className="h-2 bg-stone-100 overflow-hidden">
                      <div className="h-full bg-[#650E1B]" style={{ width: `${widthPct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="pt-3 border-t border-stone-100">
            <h4 className="text-xs font-semibold uppercase text-stone-500 mb-2">Age Distribution</h4>
            {ageCounts.size === 0 ? (
              <p className="text-xs text-stone-500">No age-group breakdown yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {[...ageCounts.entries()].map(([group, count]) => (
                  <span
                    key={group}
                    className="px-2.5 py-1 text-xs bg-stone-100 border border-stone-200 text-stone-700"
                  >
                    {group}: <strong>{count}</strong>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="bg-white border border-stone-200 p-5">
          <h3 className="font-semibold text-stone-800 mb-3">Recent Audit Activity</h3>
          {auditLogs.length === 0 ? (
            <p className="text-sm text-stone-500">No audit entries recorded yet for this edition.</p>
          ) : (
            <ul className="divide-y divide-stone-100 text-xs">
              {auditLogs.slice(0, 8).map((log) => (
                <li key={log.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <span className="font-semibold text-[#650E1B]">{log.action}</span>
                    <span className="text-stone-500 ml-2">({log.entity_type})</span>
                  </div>
                  <span className="text-stone-400 shrink-0">
                    {new Date(log.created_at).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
