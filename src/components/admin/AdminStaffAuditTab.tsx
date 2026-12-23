import React, { useState } from 'react';
import { UserPlus, Shield, Power } from 'lucide-react';
import { adminManageStaff } from '../../services/adminService';
import type { AuditLogRecord, StaffRole, StaffWithRole } from '../../types/database';

interface AdminStaffAuditTabProps {
  mode: 'staff' | 'audit';
  accessToken: string;
  currentUserId: string;
  staff: StaffWithRole[];
  auditLogs: AuditLogRecord[];
  onRefresh: () => Promise<void>;
}

export const AdminStaffAuditTab: React.FC<AdminStaffAuditTabProps> = ({
  mode,
  accessToken,
  currentUserId,
  staff,
  auditLogs,
  onRefresh,
}) => {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    assignedCheckpoint: '',
    role: 'volunteer' as StaffRole,
    password: '',
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [logSearch, setLogSearch] = useState('');

  if (mode === 'audit') {
    const filteredLogs = auditLogs.filter((l) => {
      if (!logSearch.trim()) return true;
      const q = logSearch.toLowerCase();
      return (
        l.action.toLowerCase().includes(q) ||
        l.entity_type.toLowerCase().includes(q) ||
        (l.actor_role ?? '').toLowerCase().includes(q) ||
        JSON.stringify(l.details).toLowerCase().includes(q)
      );
    });

    return (
      <div className="space-y-4">
        <div className="bg-white border border-stone-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#650E1B]">Immutable Audit Logs</h2>
            <p className="text-xs text-stone-500">Tracks registrations, check-ins, distributions, pass actions, and configuration changes.</p>
          </div>
          <input
            type="text"
            value={logSearch}
            onChange={(e) => setLogSearch(e.target.value)}
            placeholder="Filter action, entity, details..."
            className="min-h-[38px] border border-stone-300 px-3 text-sm w-full sm:w-64"
          />
        </div>

        <div className="bg-white border border-stone-200 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 border-b uppercase text-stone-600">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Actor Role</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredLogs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-2.5 whitespace-nowrap text-stone-500">
                    {new Date(log.created_at).toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-[#650E1B]">{log.action}</td>
                  <td className="px-4 py-2.5 uppercase">{log.actor_role ?? 'system'}</td>
                  <td className="px-4 py-2.5 font-mono">{log.entity_type}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-stone-600 max-w-md truncate">
                    {JSON.stringify(log.details)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await adminManageStaff(
        {
          action: 'create_staff',
          ...form,
        },
        accessToken
      );

      if (res.errorCode) {
        setMsg(`Failed: ${res.errorCode}`);
        return;
      }

      setForm({
        fullName: '',
        email: '',
        phone: '',
        assignedCheckpoint: '',
        role: 'volunteer',
        password: '',
      });
      setMsg('Staff account created successfully.');
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleToggleActive = async (member: StaffWithRole) => {
    setBusy(true);
    try {
      await adminManageStaff(
        {
          action: 'toggle_active',
          userId: member.id,
          isActive: !member.is_active,
        },
        accessToken
      );
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 p-5">
        <h2 className="text-lg font-bold text-[#650E1B]">Volunteer & Administrator Accounts</h2>
        <p className="text-xs text-stone-500">
          Volunteers are strictly restricted to QR scanning, attendance check-in, and badge/coupon distribution.
        </p>
      </div>

      {msg && (
        <div className="border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm">{msg}</div>
      )}

      <div className="bg-white border border-stone-200 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-50 border-b text-xs uppercase text-stone-600">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Checkpoint</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {staff.map((member) => (
              <tr key={member.id}>
                <td className="px-4 py-3 font-medium">{member.full_name}</td>
                <td className="px-4 py-3 text-xs text-stone-600">{member.email}</td>
                <td className="px-4 py-3 text-xs">{member.assigned_checkpoint || '—'}</td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold uppercase bg-stone-100 border">
                    <Shield className="h-3 w-3 text-[#E87524]" />
                    {member.role}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs">
                  {member.is_active ? (
                    <span className="text-emerald-700 font-semibold">Active</span>
                  ) : (
                    <span className="text-red-700 font-semibold">Deactivated</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  {member.id === currentUserId ? (
                    <span className="text-xs text-stone-400">You</span>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleToggleActive(member)}
                      className="inline-flex items-center gap-1 border border-stone-300 px-2.5 py-1 text-xs font-medium hover:bg-stone-50 cursor-pointer"
                    >
                      <Power className="h-3.5 w-3.5" />
                      <span>{member.is_active ? 'Deactivate' : 'Activate'}</span>
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Staff Account Form */}
      <form onSubmit={handleCreateStaff} className="bg-white border border-stone-200 p-5 space-y-4">
        <h3 className="font-bold text-stone-800 flex items-center gap-2">
          <UserPlus className="h-4 w-4 text-[#E87524]" />
          <span>Create Volunteer / Admin Account</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <input
            type="text"
            required
            placeholder="Full Name"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="min-h-[40px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="email"
            required
            placeholder="Email Address"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="min-h-[40px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="Temporary Password (min 8 chars)"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="min-h-[40px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="tel"
            placeholder="Phone (Optional)"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="min-h-[40px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            placeholder="Assigned Gate / Checkpoint"
            value={form.assignedCheckpoint}
            onChange={(e) => setForm({ ...form, assignedCheckpoint: e.target.value })}
            className="min-h-[40px] border border-stone-300 px-3 text-sm"
          />
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value as StaffRole })}
            className="min-h-[40px] border border-stone-300 px-3 text-sm bg-white"
          >
            <option value="volunteer">Volunteer (QR Scanner Only)</option>
            <option value="admin">Administrator (Full Access)</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="bg-[#650E1B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#440710] cursor-pointer"
        >
          {busy ? 'Creating...' : 'Create Staff Account'}
        </button>
      </form>
    </div>
  );
};
