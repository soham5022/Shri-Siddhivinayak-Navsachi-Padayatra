import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, Search, ShieldBan, ShieldCheck, X } from 'lucide-react';
import { exportParticipantsCsv, exportParticipantsExcel } from '../../lib/exportUtils';
import { updateDigitalPassStatus, updateParticipantStatus } from '../../services/adminService';
import type {
  AdminParticipantRow,
  ParticipantStatus,
  RegistrationFieldConfig,
} from '../../types/database';

interface AdminParticipantsTabProps {
  eventId: string;
  passPrefix: string;
  participants: AdminParticipantRow[];
  fields: RegistrationFieldConfig[];
  onRefresh: () => Promise<void>;
}

export const AdminParticipantsTab: React.FC<AdminParticipantsTabProps> = ({
  eventId,
  passPrefix,
  participants,
  fields,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [attendanceFilter, setAttendanceFilter] = useState<string>('all');
  const [distFilter, setDistFilter] = useState<string>('all');
  const [selectedParticipant, setSelectedParticipant] = useState<AdminParticipantRow | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return participants.filter((p) => {
      if (q) {
        const match =
          p.full_name.toLowerCase().includes(q) ||
          p.mobile_number.includes(q) ||
          p.registration_code.toLowerCase().includes(q) ||
          (p.locality ?? '').toLowerCase().includes(q);
        if (!match) return false;
      }
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (attendanceFilter === 'checked_in' && !p.checked_in_at) return false;
      if (attendanceFilter === 'not_checked_in' && p.checked_in_at) return false;
      if (distFilter === 'badge_done' && !p.badge_distributed_at) return false;
      if (distFilter === 'coupon_done' && !p.coupon_distributed_at) return false;
      return true;
    });
  }, [attendanceFilter, distFilter, participants, search, statusFilter]);

  const handleStatusChange = async (participantId: string, nextStatus: ParticipantStatus) => {
    setBusyId(participantId);
    try {
      await updateParticipantStatus(eventId, participantId, nextStatus);
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleTogglePass = async (p: AdminParticipantRow) => {
    setBusyId(p.id);
    try {
      const next = p.pass_status === 'active' ? 'revoked' : 'active';
      await updateDigitalPassStatus(eventId, p.id, next);
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-stone-200 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-[#650E1B]">
            Participants & Attendance ({filtered.length})
          </h2>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={() => exportParticipantsCsv(filtered, fields, passPrefix)}
              className="inline-flex items-center gap-1.5 border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={() => void exportParticipantsExcel(filtered, fields, passPrefix)}
              className="inline-flex items-center gap-1.5 bg-[#650E1B] px-3.5 py-2 text-xs font-semibold text-[#FFF8ED] hover:bg-[#440710] disabled:opacity-50 cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#E87524]" aria-hidden="true" />
              <span>Export Excel (.xlsx)</span>
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-stone-400 absolute left-3 top-3" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, mobile, ID..."
              className="w-full min-h-[40px] border border-stone-300 pl-9 pr-3 text-sm"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="min-h-[40px] border border-stone-300 px-3 text-sm bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="pending">Pending</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={attendanceFilter}
            onChange={(e) => setAttendanceFilter(e.target.value)}
            className="min-h-[40px] border border-stone-300 px-3 text-sm bg-white"
          >
            <option value="all">Attendance: All</option>
            <option value="checked_in">Checked In</option>
            <option value="not_checked_in">Not Checked In</option>
          </select>

          <select
            value={distFilter}
            onChange={(e) => setDistFilter(e.target.value)}
            className="min-h-[40px] border border-stone-300 px-3 text-sm bg-white"
          >
            <option value="all">Distributions: All</option>
            <option value="badge_done">Badge Distributed</option>
            <option value="coupon_done">Coupon Distributed</option>
          </select>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white border border-stone-200 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-50 border-b border-stone-200 text-xs uppercase text-stone-600">
            <tr>
              <th className="px-4 py-3">Reg ID</th>
              <th className="px-4 py-3">Devotee</th>
              <th className="px-4 py-3">Mobile</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Check-In</th>
              <th className="px-4 py-3">Badge / Coupon</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-stone-500">
                  No participants match the current filters.
                </td>
              </tr>
            ) : (
              filtered.map((p) => (
                <tr key={p.id} className="hover:bg-stone-50/70">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-[#650E1B]">
                    {p.registration_code}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setSelectedParticipant(p)}
                      className="font-medium text-stone-900 hover:text-[#650E1B] underline-offset-2 hover:underline text-left cursor-pointer"
                    >
                      {p.full_name}
                    </button>
                    {p.locality && <div className="text-xs text-stone-500">{p.locality}</div>}
                  </td>
                  <td className="px-4 py-3 text-stone-700 font-mono text-xs">{p.mobile_number}</td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Status for ${p.full_name}`}
                      disabled={busyId === p.id}
                      value={p.status}
                      onChange={(e) =>
                        void handleStatusChange(p.id, e.target.value as ParticipantStatus)
                      }
                      className="border border-stone-300 bg-white px-2 py-1 text-xs font-semibold"
                    >
                      <option value="confirmed">Confirmed</option>
                      <option value="pending">Pending</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {p.checked_in_at ? (
                      <span className="text-emerald-700 font-semibold">
                        {new Date(p.checked_in_at).toLocaleTimeString()}
                      </span>
                    ) : (
                      <span className="text-stone-400">Pending</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs space-x-1.5">
                    <span
                      className={`px-2 py-0.5 border ${
                        p.badge_distributed_at
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-stone-50 border-stone-200 text-stone-500'
                      }`}
                    >
                      B: {p.badge_distributed_at ? 'Yes' : 'No'}
                    </span>
                    <span
                      className={`px-2 py-0.5 border ${
                        p.coupon_distributed_at
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-stone-50 border-stone-200 text-stone-500'
                      }`}
                    >
                      C: {p.coupon_distributed_at ? 'Yes' : 'No'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      disabled={busyId === p.id}
                      onClick={() => void handleTogglePass(p)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border cursor-pointer ${
                        p.pass_status === 'active'
                          ? 'border-red-200 text-red-700 hover:bg-red-50'
                          : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                      }`}
                    >
                      {p.pass_status === 'active' ? (
                        <>
                          <ShieldBan className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Revoke Pass</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Activate Pass</span>
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Participant Inspector Modal */}
      {selectedParticipant && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-stone-300 max-w-lg w-full p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-lg text-[#650E1B]">{selectedParticipant.full_name}</h3>
                <p className="font-mono text-xs text-stone-500">{selectedParticipant.registration_code}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedParticipant(null)}
                className="p-1.5 text-stone-500 hover:text-stone-900 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="divide-y divide-stone-100 text-sm">
              <div className="py-2 flex justify-between">
                <dt className="text-stone-500">Mobile</dt>
                <dd className="font-mono">{selectedParticipant.mobile_number}</dd>
              </div>
              <div className="py-2 flex justify-between">
                <dt className="text-stone-500">Email</dt>
                <dd>{selectedParticipant.email || '—'}</dd>
              </div>
              <div className="py-2 flex justify-between">
                <dt className="text-stone-500">Emergency Contact</dt>
                <dd className="font-mono">{selectedParticipant.emergency_contact || '—'}</dd>
              </div>
              <div className="py-2 flex justify-between">
                <dt className="text-stone-500">Registered At</dt>
                <dd>{new Date(selectedParticipant.created_at).toLocaleString()}</dd>
              </div>
              {(selectedParticipant.responses ?? []).map((resp) => (
                <div key={resp.id} className="py-2 flex justify-between gap-4">
                  <dt className="text-stone-500">{resp.field_key}</dt>
                  <dd className="text-right font-medium">{resp.response_value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
    </div>
  );
};
