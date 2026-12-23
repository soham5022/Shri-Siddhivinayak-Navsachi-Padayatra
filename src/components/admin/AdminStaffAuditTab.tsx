import React, { useState } from 'react';
import { UserPlus, Shield, Power } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { adminManageStaff } from '../../services/adminService';
import type { AuditLogRecord, StaffRole, StaffWithRole } from '../../types/database';

interface AdminStaffAuditTabProps {
  mode: 'staff' | 'audit';
  accessToken: string;
  currentUserId: string;
  isSuperAdmin?: boolean;
  staff: StaffWithRole[];
  auditLogs: AuditLogRecord[];
  onRefresh: () => Promise<void>;
}

export const AdminStaffAuditTab: React.FC<AdminStaffAuditTabProps> = ({
  mode,
  accessToken,
  currentUserId,
  isSuperAdmin = true,
  staff,
  auditLogs,
  onRefresh,
}) => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'mr';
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
  const [isError, setIsError] = useState(false);
  const [logSearch, setLogSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');

  const localeTag = lang === 'mr' ? 'mr-IN' : 'en-IN';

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
            <h2 className="text-lg font-bold text-[#650E1B]">{t('admin.audit.title')}</h2>
            <p className="text-xs text-stone-500">{t('admin.audit.subtitle')}</p>
          </div>
          <input
            type="text"
            aria-label={t('admin.audit.searchPlaceholder')}
            value={logSearch}
            onChange={(e) => setLogSearch(e.target.value)}
            placeholder={t('admin.audit.searchPlaceholder')}
            className="min-h-[38px] border border-stone-300 px-3 text-sm w-full sm:w-64"
          />
        </div>

        <div className="bg-white border border-stone-200 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 border-b uppercase text-stone-600">
              <tr>
                <th className="px-4 py-3">{t('admin.audit.colTime')}</th>
                <th className="px-4 py-3">{t('admin.audit.colAction')}</th>
                <th className="px-4 py-3">{t('admin.audit.colActor')}</th>
                <th className="px-4 py-3">{t('admin.audit.colEntity')}</th>
                <th className="px-4 py-3">{t('admin.audit.colDetails')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-stone-500">
                    {t('admin.audit.empty')}
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-2.5 whitespace-nowrap text-stone-500">
                      {new Date(log.created_at).toLocaleString(localeTag)}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-[#650E1B]">{log.action}</td>
                    <td className="px-4 py-2.5 uppercase">{log.actor_role ?? 'system'}</td>
                    <td className="px-4 py-2.5 font-mono">{log.entity_type}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-stone-600 max-w-md truncate">
                      {JSON.stringify(log.details)}
                    </td>
                  </tr>
                ))
              )}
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
    setIsError(false);
    try {
      const res = await adminManageStaff(
        {
          action: 'create_staff',
          ...form,
        },
        accessToken
      );

      if (res.errorCode) {
        setIsError(true);
        setMsg(`${t('admin.saveError')} (${res.errorCode})`);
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
      setMsg(t('admin.staff.createSuccess'));
      await onRefresh();
    } catch (err) {
      setIsError(true);
      setMsg(err instanceof Error ? err.message : t('admin.saveError'));
    } finally {
      setBusy(false);
    }
  };

  const handleToggleActive = async (member: StaffWithRole) => {
    setBusy(true);
    setMsg(null);
    setIsError(false);
    try {
      const res = await adminManageStaff(
        {
          action: 'toggle_active',
          userId: member.id,
          isActive: !member.is_active,
        },
        accessToken
      );
      if (res.errorCode) {
        setIsError(true);
        setMsg(`${t('admin.saveError')} (${res.errorCode})`);
        return;
      }
      await onRefresh();
    } catch (err) {
      setIsError(true);
      setMsg(err instanceof Error ? err.message : t('admin.saveError'));
    } finally {
      setBusy(false);
    }
  };

  const filteredStaff = staff.filter((member) =>
    roleFilter === 'all' ? true : member.role === roleFilter
  );

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#650E1B]">{t('admin.staff.title')}</h2>
          <p className="text-xs text-stone-500">{t('admin.staff.subtitle')}</p>
        </div>
        <select
          aria-label={t('admin.staff.filterAllRoles')}
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="min-h-[38px] border border-stone-300 px-3 text-xs bg-white"
        >
          <option value="all">{t('admin.staff.filterAllRoles')}</option>
          <option value="super_admin">{t('roles.super_admin')}</option>
          <option value="event_admin">{t('roles.event_admin')}</option>
          <option value="volunteer">{t('roles.volunteer')}</option>
        </select>
      </div>

      {!isSuperAdmin && (
        <div className="border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
          {t('admin.staff.superAdminRequired')}
        </div>
      )}

      {msg && (
        <div
          role={isError ? 'alert' : 'status'}
          className={`border px-4 py-2.5 text-sm ${
            isError
              ? 'border-red-300 bg-red-50 text-red-900'
              : 'border-emerald-300 bg-emerald-50 text-emerald-900'
          }`}
        >
          {msg}
        </div>
      )}

      <div className="bg-white border border-stone-200 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-50 border-b text-xs uppercase text-stone-600">
            <tr>
              <th className="px-4 py-3">{t('admin.staff.fullName')}</th>
              <th className="px-4 py-3">{t('admin.staff.email')}</th>
              <th className="px-4 py-3">Checkpoint</th>
              <th className="px-4 py-3">{t('admin.staff.roleLabel')}</th>
              <th className="px-4 py-3">{t('admin.participants.colStatus')}</th>
              <th className="px-4 py-3 text-right">{t('admin.participants.colActions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {filteredStaff.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-stone-500">
                  {t('admin.staff.empty')}
                </td>
              </tr>
            ) : (
              filteredStaff.map((member) => {
                const isTargetAdmin =
                  member.role === 'super_admin' || member.role === 'event_admin';
                const canToggle = member.id !== currentUserId && (!isTargetAdmin || isSuperAdmin);
                return (
                  <tr key={member.id}>
                    <td className="px-4 py-3 font-medium">{member.full_name}</td>
                    <td className="px-4 py-3 text-xs text-stone-600">{member.email}</td>
                    <td className="px-4 py-3 text-xs">{member.assigned_checkpoint || '—'}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold bg-stone-100 border">
                        <Shield className="h-3 w-3 text-[#B44B09]" aria-hidden="true" />
                        {t(`roles.${member.role}`)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {member.is_active ? (
                        <span className="text-emerald-700 font-semibold">
                          {t('admin.staff.active')}
                        </span>
                      ) : (
                        <span className="text-red-700 font-semibold">
                          {t('admin.staff.inactive')}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {member.id === currentUserId ? (
                        <span className="text-xs text-stone-400">{t('admin.staff.you')}</span>
                      ) : canToggle ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleToggleActive(member)}
                          className="inline-flex items-center gap-1 border border-stone-300 px-2.5 py-1 text-xs font-medium hover:bg-stone-50 cursor-pointer"
                        >
                          <Power className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {member.is_active
                              ? t('admin.staff.deactivate')
                              : t('admin.staff.activate')}
                          </span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-stone-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Add Staff Account Form */}
      <form onSubmit={handleCreateStaff} className="bg-white border border-stone-200 p-5 space-y-4">
        <h3 className="font-bold text-stone-800 flex items-center gap-2">
          <UserPlus className="h-4 w-4 text-[#E87524]" aria-hidden="true" />
          <span>{t('admin.staff.createTitle')}</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <input
            type="text"
            required
            placeholder={t('admin.staff.fullName')}
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="min-h-[40px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="email"
            required
            placeholder={t('admin.staff.email')}
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="min-h-[40px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder={t('admin.staff.tempPassword')}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="min-h-[40px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="tel"
            placeholder={t('admin.staff.phone')}
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="min-h-[40px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            placeholder="Checkpoint / Gate"
            value={form.assignedCheckpoint}
            onChange={(e) => setForm({ ...form, assignedCheckpoint: e.target.value })}
            className="min-h-[40px] border border-stone-300 px-3 text-sm"
          />
          <select
            aria-label={t('admin.staff.roleLabel')}
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value as StaffRole })}
            className="min-h-[40px] border border-stone-300 px-3 text-sm bg-white"
          >
            <option value="volunteer">{t('roles.volunteer')}</option>
            {isSuperAdmin && (
              <>
                <option value="event_admin">{t('roles.event_admin')}</option>
                <option value="super_admin">{t('roles.super_admin')}</option>
              </>
            )}
          </select>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="bg-[#650E1B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#440710] cursor-pointer"
        >
          {busy ? t('admin.staff.creating') : t('admin.staff.createBtn')}
        </button>
      </form>
    </div>
  );
};
