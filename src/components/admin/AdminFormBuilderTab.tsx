import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { isSensitiveFieldDefinition } from '../../lib/validation';
import { deleteEditionRow, saveEditionRow } from '../../services/adminService';
import type { FieldType, RegistrationFieldConfig } from '../../types/database';

interface AdminFormBuilderTabProps {
  eventId: string;
  fields: RegistrationFieldConfig[];
  onRefresh: () => Promise<void>;
}

export const AdminFormBuilderTab: React.FC<AdminFormBuilderTabProps> = ({
  eventId,
  fields,
  onRefresh,
}) => {
  const { t } = useTranslation();
  const [newField, setNewField] = useState({
    field_key: '',
    field_type: 'text' as FieldType,
    label_mr: '',
    label_en: '',
    placeholder_mr: '',
    placeholder_en: '',
    optionsCsv: '',
    is_required: false,
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleToggle = async (
    field: RegistrationFieldConfig,
    prop: 'is_required' | 'is_enabled'
  ) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await saveEditionRow<RegistrationFieldConfig>('registration_fields', eventId, {
        id: field.id,
        [prop]: !field[prop],
      });
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('admin.saveError'));
    } finally {
      setBusy(false);
    }
  };

  const handleAddField = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const cleanKey = newField.field_key
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_');

    if (!cleanKey || !newField.label_mr.trim() || !newField.label_en.trim()) {
      setErrorMsg(t('admin.saveError'));
      return;
    }

    if (isSensitiveFieldDefinition(cleanKey, newField.label_mr, newField.label_en)) {
      setErrorMsg(t('admin.formBuilder.sensitiveError'));
      return;
    }

    const options =
      newField.field_type === 'select'
        ? newField.optionsCsv
            .split(',')
            .map((part) => part.trim())
            .filter(Boolean)
            .map((part) => ({
              value: part.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
              label_mr: part,
              label_en: part,
            }))
        : [];

    setBusy(true);
    try {
      await saveEditionRow<RegistrationFieldConfig>('registration_fields', eventId, {
        field_key: cleanKey,
        field_type: newField.field_type,
        label_mr: newField.label_mr.trim(),
        label_en: newField.label_en.trim(),
        placeholder_mr: newField.placeholder_mr.trim() || null,
        placeholder_en: newField.placeholder_en.trim() || null,
        options,
        is_required: newField.is_required,
        is_enabled: true,
        is_system: false,
        display_order: fields.length + 1,
      });

      setNewField({
        field_key: '',
        field_type: 'text',
        label_mr: '',
        label_en: '',
        placeholder_mr: '',
        placeholder_en: '',
        optionsCsv: '',
        is_required: false,
      });
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('admin.saveError'));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (field: RegistrationFieldConfig) => {
    if (field.is_system) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await deleteEditionRow('registration_fields', eventId, field.id);
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('admin.saveError'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 p-5">
        <h2 className="text-lg font-bold text-[#650E1B]">{t('admin.formBuilder.title')}</h2>
        <p className="text-xs text-stone-500">{t('admin.formBuilder.subtitle')}</p>
      </div>

      {/* Existing Fields Table */}
      <div className="bg-white border border-stone-200 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-50 border-b text-xs uppercase text-stone-600">
            <tr>
              <th className="px-4 py-3">#</th>
              <th className="px-4 py-3">Key</th>
              <th className="px-4 py-3">Labels (MR / EN)</th>
              <th className="px-4 py-3">{t('admin.formBuilder.fieldType')}</th>
              <th className="px-4 py-3">{t('admin.formBuilder.required')}</th>
              <th className="px-4 py-3">{t('admin.formBuilder.visible')}</th>
              <th className="px-4 py-3 text-right">{t('admin.participants.colActions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {fields.map((field) => (
              <tr key={field.id}>
                <td className="px-4 py-3 text-xs">{field.display_order}</td>
                <td className="px-4 py-3 font-mono text-xs">{field.field_key}</td>
                <td className="px-4 py-3">
                  <div className="font-medium">{field.label_mr}</div>
                  <div className="text-xs text-stone-500">{field.label_en}</div>
                </td>
                <td className="px-4 py-3 text-xs uppercase">{field.field_type}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    disabled={busy || field.is_system}
                    onClick={() => void handleToggle(field, 'is_required')}
                    className={`px-2.5 py-1 text-xs font-semibold border cursor-pointer disabled:opacity-60 ${
                      field.is_required
                        ? 'bg-[#650E1B] text-white border-[#650E1B]'
                        : 'bg-stone-50 text-stone-600 border-stone-300'
                    }`}
                  >
                    {field.is_required
                      ? t('admin.formBuilder.required')
                      : t('admin.formBuilder.optional')}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    disabled={busy || field.is_system}
                    onClick={() => void handleToggle(field, 'is_enabled')}
                    className={`px-2.5 py-1 text-xs font-semibold border cursor-pointer disabled:opacity-60 ${
                      field.is_enabled
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : 'bg-stone-100 text-stone-500 border-stone-300'
                    }`}
                  >
                    {field.is_enabled
                      ? t('admin.formBuilder.visible')
                      : t('admin.formBuilder.hidden')}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  {field.is_system ? (
                    <span className="text-[11px] text-stone-400">
                      {t('admin.formBuilder.system')}
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDelete(field)}
                      aria-label={`Delete ${field.field_key}`}
                      className="text-red-700 hover:bg-red-50 p-1.5 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add New Custom Field */}
      <form onSubmit={handleAddField} className="bg-white border border-stone-200 p-5 space-y-4">
        <h3 className="font-bold text-stone-800 flex items-center gap-2">
          <Plus className="h-4 w-4 text-[#E87524]" aria-hidden="true" />
          <span>{t('admin.formBuilder.addTitle')}</span>
        </h3>

        {errorMsg && (
          <div role="alert" className="border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">
              {t('admin.formBuilder.fieldKey')}
            </label>
            <input
              type="text"
              required
              value={newField.field_key}
              onChange={(e) => setNewField({ ...newField, field_key: e.target.value })}
              placeholder="blood_group / t_shirt_size"
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              {t('admin.formBuilder.fieldType')}
            </label>
            <select
              value={newField.field_type}
              onChange={(e) => setNewField({ ...newField, field_type: e.target.value as FieldType })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm bg-white"
            >
              <option value="text">{t('admin.formBuilder.typeText')}</option>
              <option value="tel">{t('admin.formBuilder.typeTel')}</option>
              <option value="email">{t('admin.formBuilder.typeEmail')}</option>
              <option value="number">{t('admin.formBuilder.typeNumber')}</option>
              <option value="select">{t('admin.formBuilder.typeSelect')}</option>
              <option value="textarea">{t('admin.formBuilder.typeTextarea')}</option>
              <option value="checkbox">{t('admin.formBuilder.typeCheckbox')}</option>
            </select>
          </div>
          <div className="flex items-end pb-2">
            <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={newField.is_required}
                onChange={(e) => setNewField({ ...newField, is_required: e.target.checked })}
              />
              <span>{t('admin.formBuilder.required')}</span>
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              {t('admin.formBuilder.labelMr')}
            </label>
            <input
              type="text"
              required
              value={newField.label_mr}
              onChange={(e) => setNewField({ ...newField, label_mr: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              {t('admin.formBuilder.labelEn')}
            </label>
            <input
              type="text"
              required
              value={newField.label_en}
              onChange={(e) => setNewField({ ...newField, label_en: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>

          {newField.field_type === 'select' && (
            <div>
              <label className="block text-xs font-semibold mb-1">
                {t('admin.formBuilder.optionsCsv')}
              </label>
              <input
                type="text"
                required
                value={newField.optionsCsv}
                onChange={(e) => setNewField({ ...newField, optionsCsv: e.target.value })}
                placeholder="Small, Medium, Large, XL"
                className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
              />
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={busy}
          className="bg-[#650E1B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#440710] cursor-pointer"
        >
          {t('admin.formBuilder.addBtn')}
        </button>
      </form>
    </div>
  );
};
