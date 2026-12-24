import React, { useState } from 'react';
import { AlertCircle, ChevronDown, ChevronUp, Plus, Save, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { deleteEditionRow, saveEditionRow } from '../../services/adminService';
import { isSensitiveFieldDefinition } from '../../lib/validation';
import type { FieldType, RegistrationFieldConfig, SelectOption } from '../../types/database';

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
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'mr';

  const [newField, setNewField] = useState<{
    field_key: string;
    field_type: FieldType;
    label_mr: string;
    label_en: string;
    placeholder_mr: string;
    placeholder_en: string;
    optionsCsv: string;
    is_required: boolean;
  }>({
    field_key: '',
    field_type: 'text',
    label_mr: '',
    label_en: '',
    placeholder_mr: '',
    placeholder_en: '',
    optionsCsv: '',
    is_required: false,
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    placeholder_mr: string;
    placeholder_en: string;
    optionsCsv: string;
    minLength: string;
    maxLength: string;
  }>({ placeholder_mr: '', placeholder_en: '', optionsCsv: '', minLength: '', maxLength: '' });

  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const toggleFieldFlag = async (
    field: RegistrationFieldConfig,
    prop: 'is_required' | 'is_enabled'
  ) => {
    setBusy(field.id);
    setError(null);
    try {
      await saveEditionRow<RegistrationFieldConfig>('registration_fields', eventId, {
        id: field.id,
        [prop]: !field[prop],
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('admin.saveError'));
    } finally {
      setBusy(null);
    }
  };

  const startEditingField = (f: RegistrationFieldConfig) => {
    if (editingId === f.id) {
      setEditingId(null);
      return;
    }
    const opts = Array.isArray(f.options)
      ? f.options.map((o) => `${o.value}|${o.label_mr}|${o.label_en}`).join(', ')
      : '';
    setEditingId(f.id);
    setEditDraft({
      placeholder_mr: f.placeholder_mr ?? '',
      placeholder_en: f.placeholder_en ?? '',
      optionsCsv: opts,
      minLength: f.validation_rules?.minLength != null ? String(f.validation_rules.minLength) : '',
      maxLength: f.validation_rules?.maxLength != null ? String(f.validation_rules.maxLength) : '',
    });
  };

  const handleSaveFieldConfig = async (f: RegistrationFieldConfig) => {
    setBusy(f.id);
    setError(null);
    try {
      let options: SelectOption[] = f.options ?? [];
      if (f.field_type === 'select' || f.field_type === 'radio') {
        options = editDraft.optionsCsv
          .split(',')
          .map((chunk) => chunk.trim())
          .filter(Boolean)
          .map((chunk) => {
            const parts = chunk.split('|').map((s) => s.trim());
            const value = parts[0];
            return {
              value,
              label_mr: parts[1] || value,
              label_en: parts[2] || value,
            };
          });
      }

      const nextRules = { ...(f.validation_rules ?? {}) };
      if (editDraft.minLength.trim()) nextRules.minLength = Number(editDraft.minLength);
      else delete nextRules.minLength;
      if (editDraft.maxLength.trim()) nextRules.maxLength = Number(editDraft.maxLength);
      else delete nextRules.maxLength;

      await saveEditionRow<RegistrationFieldConfig>('registration_fields', eventId, {
        id: f.id,
        placeholder_mr: editDraft.placeholder_mr.trim() || null,
        placeholder_en: editDraft.placeholder_en.trim() || null,
        options,
        validation_rules: nextRules,
      });
      setEditingId(null);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('admin.saveError'));
    } finally {
      setBusy(null);
    }
  };

  const handleAddField = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const sanitizedKey = newField.field_key
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '_');

    if (!sanitizedKey || !newField.label_mr.trim() || !newField.label_en.trim()) {
      setError(t('admin.saveError'));
      return;
    }

    if (isSensitiveFieldDefinition(sanitizedKey, newField.label_mr, newField.label_en)) {
      setError(t('admin.formBuilder.sensitiveError'));
      return;
    }

    const options =
      newField.field_type === 'select' || newField.field_type === 'radio'
        ? newField.optionsCsv
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean)
            .map((val) => ({ value: val, label_mr: val, label_en: val }))
        : [];

    setBusy('add');
    try {
      await saveEditionRow<RegistrationFieldConfig>('registration_fields', eventId, {
        field_key: sanitizedKey,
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
      setError(err instanceof Error ? err.message : t('admin.saveError'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 p-5">
        <h2 className="text-lg font-bold text-[#650E1B]">{t('admin.formBuilder.title')}</h2>
        <p className="text-xs text-stone-500 mt-1">{t('admin.formBuilder.subtitle')}</p>
      </div>

      {error && (
        <div role="alert" className="bg-red-50 border border-red-300 text-red-900 p-3 text-sm flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Existing Configured Fields */}
      <div className="bg-white border border-stone-200 divide-y divide-stone-100">
        {fields.map((f) => {
          const isEditing = editingId === f.id;
          return (
            <div key={f.id} className="p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-[#650E1B]">
                      {lang === 'mr' ? f.label_mr : f.label_en}
                    </span>
                    <span className="font-mono text-xs bg-stone-100 px-2 py-0.5 text-stone-600">
                      {f.field_key} ({f.field_type})
                    </span>
                    {f.is_system && (
                      <span className="text-[11px] bg-amber-50 border border-amber-200 text-amber-800 px-2 py-0.5">
                        {t('admin.formBuilder.system')}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {f.label_mr} / {f.label_en}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busy === f.id}
                    onClick={() => void toggleFieldFlag(f, 'is_required')}
                    className={`px-3 py-1 text-xs font-semibold border cursor-pointer ${
                      f.is_required
                        ? 'bg-[#650E1B] text-[#FFF8ED] border-[#650E1B]'
                        : 'bg-white text-stone-700 border-stone-300'
                    }`}
                  >
                    {f.is_required ? t('admin.formBuilder.required') : t('admin.formBuilder.optional')}
                  </button>

                  <button
                    type="button"
                    disabled={busy === f.id}
                    onClick={() => void toggleFieldFlag(f, 'is_enabled')}
                    className={`px-3 py-1 text-xs font-semibold border cursor-pointer ${
                      f.is_enabled
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-stone-100 text-stone-500 border-stone-300'
                    }`}
                  >
                    {f.is_enabled ? t('admin.formBuilder.visible') : t('admin.formBuilder.hidden')}
                  </button>

                  <button
                    type="button"
                    onClick={() => startEditingField(f)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border border-stone-300 text-stone-700 hover:bg-stone-50 cursor-pointer"
                  >
                    {isEditing ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    <span>{t('admin.formBuilder.editOptions')}</span>
                  </button>

                  {!f.is_system && (
                    <button
                      type="button"
                      disabled={busy === f.id}
                      onClick={async () => {
                        await deleteEditionRow('registration_fields', eventId, f.id);
                        await onRefresh();
                      }}
                      aria-label={t('admin.common.delete')}
                      className="p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {isEditing && (
                <div className="border-t border-stone-100 pt-3 grid grid-cols-1 md:grid-cols-2 gap-3 bg-stone-50/70 p-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                      {t('admin.formBuilder.placeholderMr')}
                    </label>
                    <input
                      type="text"
                      value={editDraft.placeholder_mr}
                      onChange={(e) =>
                        setEditDraft({ ...editDraft, placeholder_mr: e.target.value })
                      }
                      className="w-full min-h-[36px] border border-stone-300 px-2.5 text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                      {t('admin.formBuilder.placeholderEn')}
                    </label>
                    <input
                      type="text"
                      value={editDraft.placeholder_en}
                      onChange={(e) =>
                        setEditDraft({ ...editDraft, placeholder_en: e.target.value })
                      }
                      className="w-full min-h-[36px] border border-stone-300 px-2.5 text-xs bg-white"
                    />
                  </div>

                  {(f.field_type === 'select' || f.field_type === 'radio') && (
                    <div className="md:col-span-2">
                      <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                        {t('admin.formBuilder.optionsCsv')} (format: value|Marathi|English)
                      </label>
                      <input
                        type="text"
                        value={editDraft.optionsCsv}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, optionsCsv: e.target.value })
                        }
                        className="w-full min-h-[36px] border border-stone-300 px-2.5 text-xs bg-white"
                      />
                    </div>
                  )}

                  {(f.field_type === 'text' || f.field_type === 'textarea') && (
                    <>
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                          Min Length (address granularity control)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={editDraft.minLength}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, minLength: e.target.value })
                          }
                          className="w-full min-h-[36px] border border-stone-300 px-2.5 text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                          Max Length
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={editDraft.maxLength}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, maxLength: e.target.value })
                          }
                          className="w-full min-h-[36px] border border-stone-300 px-2.5 text-xs bg-white"
                        />
                      </div>
                    </>
                  )}

                  <div className="md:col-span-2 flex justify-end">
                    <button
                      type="button"
                      disabled={busy === f.id}
                      onClick={() => void handleSaveFieldConfig(f)}
                      className="inline-flex items-center gap-1.5 bg-[#650E1B] px-3.5 py-1.5 text-xs font-semibold text-[#FFF8ED] hover:bg-[#440710] cursor-pointer"
                    >
                      <Save className="h-3.5 w-3.5 text-[#E87524]" />
                      <span>{t('admin.formBuilder.saveFieldConfig')}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add Custom Field Form */}
      <form onSubmit={(e) => void handleAddField(e)} className="bg-white border border-stone-200 p-5 space-y-4">
        <h3 className="font-semibold text-[#650E1B]">{t('admin.formBuilder.addTitle')}</h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.formBuilder.fieldKey')}
            </label>
            <input
              type="text"
              value={newField.field_key}
              onChange={(e) => setNewField({ ...newField, field_key: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.formBuilder.fieldType')}
            </label>
            <select
              value={newField.field_type}
              onChange={(e) =>
                setNewField({ ...newField, field_type: e.target.value as FieldType })
              }
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm bg-white"
            >
              <option value="text">{t('admin.formBuilder.typeText')}</option>
              <option value="tel">{t('admin.formBuilder.typeTel')}</option>
              <option value="email">{t('admin.formBuilder.typeEmail')}</option>
              <option value="number">{t('admin.formBuilder.typeNumber')}</option>
              <option value="select">{t('admin.formBuilder.typeSelect')}</option>
              <option value="radio">{t('admin.formBuilder.typeRadio')}</option>
              <option value="textarea">{t('admin.formBuilder.typeTextarea')}</option>
              <option value="checkbox">{t('admin.formBuilder.typeCheckbox')}</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium mt-6 cursor-pointer">
            <input
              type="checkbox"
              checked={newField.is_required}
              onChange={(e) => setNewField({ ...newField, is_required: e.target.checked })}
              className="h-4 w-4 accent-[#650E1B]"
            />
            <span>{t('admin.formBuilder.required')}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            type="text"
            placeholder={t('admin.formBuilder.labelMr')}
            value={newField.label_mr}
            onChange={(e) => setNewField({ ...newField, label_mr: e.target.value })}
            className="min-h-[40px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            placeholder={t('admin.formBuilder.labelEn')}
            value={newField.label_en}
            onChange={(e) => setNewField({ ...newField, label_en: e.target.value })}
            className="min-h-[40px] border border-stone-300 px-3 text-sm"
          />
        </div>

        {(newField.field_type === 'select' || newField.field_type === 'radio') && (
          <input
            type="text"
            placeholder={t('admin.formBuilder.optionsCsv')}
            value={newField.optionsCsv}
            onChange={(e) => setNewField({ ...newField, optionsCsv: e.target.value })}
            className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
          />
        )}

        <button
          type="submit"
          disabled={busy === 'add'}
          className="inline-flex items-center gap-2 bg-[#650E1B] px-4 py-2 text-xs font-semibold text-[#FFF8ED] hover:bg-[#440710] cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5 text-[#E87524]" />
          <span>{t('admin.formBuilder.addBtn')}</span>
        </button>
      </form>
    </div>
  );
};
