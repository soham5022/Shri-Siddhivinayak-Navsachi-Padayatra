import React, { useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  deleteEditionRow,
  saveEditionRow,
  upsertEventSettings,
} from '../../services/adminService';
import type { EventSettings, RouteStopRecord, ScheduleItemRecord } from '../../types/database';

interface AdminRouteScheduleTabProps {
  eventId: string;
  settings: EventSettings;
  routeStops: RouteStopRecord[];
  scheduleItems: ScheduleItemRecord[];
  onRefresh: () => Promise<void>;
}

export const AdminRouteScheduleTab: React.FC<AdminRouteScheduleTabProps> = ({
  eventId,
  settings,
  routeStops,
  scheduleItems,
  onRefresh,
}) => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'mr';
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [routeMeta, setRouteMeta] = useState({
    route_distance_km: settings.route_distance_km != null ? String(settings.route_distance_km) : '28.1',
    route_duration_mr: settings.route_duration_mr ?? '६ तास २४ मिनिटे',
    route_duration_en: settings.route_duration_en ?? '6 hours 24 minutes',
    google_maps_url:
      settings.google_maps_url ??
      'https://www.google.com/maps/dir/?api=1&origin=Shri+Siddhivinayak+Temple,+Sector+5,+Airoli,+Navi+Mumbai&destination=Shree+Siddhivinayak+Temple,+Prabhadevi,+Mumbai&travelmode=walking',
  });

  const [newStop, setNewStop] = useState({
    stop_role: 'intermediate' as 'start' | 'intermediate' | 'destination',
    title_mr: '',
    title_en: '',
    locality_mr: '',
    locality_en: '',
    landmark_mr: '',
    landmark_en: '',
    estimated_time_mr: '',
    estimated_time_en: '',
  });

  const [newSlot, setNewSlot] = useState({
    time_label_mr: '',
    time_label_en: '',
    title_mr: '',
    title_en: '',
    description_mr: '',
    description_en: '',
    location_mr: '',
    location_en: '',
  });

  const toggleSettingFlag = async (
    key: 'route_confirmed' | 'route_is_reference' | 'schedule_confirmed',
    value: boolean
  ) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await upsertEventSettings(eventId, { [key]: value });
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('admin.saveError'));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveRouteReferenceMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      const distNum = routeMeta.route_distance_km.trim() ? Number(routeMeta.route_distance_km) : null;
      await upsertEventSettings(eventId, {
        route_distance_km: distNum && !Number.isNaN(distNum) ? distNum : null,
        route_duration_mr: routeMeta.route_duration_mr.trim() || null,
        route_duration_en: routeMeta.route_duration_en.trim() || null,
        google_maps_url: routeMeta.google_maps_url.trim() || null,
      });
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('admin.saveError'));
    } finally {
      setBusy(false);
    }
  };

  const handleAddStop = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      await saveEditionRow<RouteStopRecord>('route_stops', eventId, {
        stop_role: newStop.stop_role,
        title_mr: newStop.title_mr.trim(),
        title_en: newStop.title_en.trim(),
        locality_mr: newStop.locality_mr.trim(),
        locality_en: newStop.locality_en.trim(),
        landmark_mr: newStop.landmark_mr.trim() || null,
        landmark_en: newStop.landmark_en.trim() || null,
        estimated_time_mr: newStop.estimated_time_mr.trim() || null,
        estimated_time_en: newStop.estimated_time_en.trim() || null,
        is_reference_only: settings.route_is_reference,
        is_published: true,
        display_order: routeStops.length + 1,
      });
      setNewStop({
        stop_role: 'intermediate',
        title_mr: '',
        title_en: '',
        locality_mr: '',
        locality_en: '',
        landmark_mr: '',
        landmark_en: '',
        estimated_time_mr: '',
        estimated_time_en: '',
      });
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('admin.saveError'));
    } finally {
      setBusy(false);
    }
  };

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      await saveEditionRow<ScheduleItemRecord>('event_schedule', eventId, {
        time_label_mr: newSlot.time_label_mr.trim(),
        time_label_en: newSlot.time_label_en.trim(),
        title_mr: newSlot.title_mr.trim(),
        title_en: newSlot.title_en.trim(),
        description_mr: newSlot.description_mr.trim() || null,
        description_en: newSlot.description_en.trim() || null,
        location_mr: newSlot.location_mr.trim() || null,
        location_en: newSlot.location_en.trim() || null,
        is_published: true,
        display_order: scheduleItems.length + 1,
      });
      setNewSlot({
        time_label_mr: '',
        time_label_en: '',
        title_mr: '',
        title_en: '',
        description_mr: '',
        description_en: '',
        location_mr: '',
        location_en: '',
      });
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('admin.saveError'));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteRow = async (table: 'route_stops' | 'event_schedule', id: string) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await deleteEditionRow(table, eventId, id);
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('admin.saveError'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {errorMsg && (
        <div role="alert" className="border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          {errorMsg}
        </div>
      )}

      {/* Route Management */}
      <section className="bg-white border border-stone-200 p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-3">
          <div>
            <h2 className="text-lg font-bold text-[#650E1B]">{t('admin.routeSchedule.routeTitle')}</h2>
            <p className="text-xs text-stone-500">{t('admin.routeSchedule.routeSubtitle')}</p>
          </div>
          <div className="flex flex-wrap gap-4 text-xs font-semibold">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                disabled={busy}
                checked={settings.route_confirmed}
                onChange={(e) => void toggleSettingFlag('route_confirmed', e.target.checked)}
              />
              <span>{t('admin.routeSchedule.routeConfirmed')}</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                disabled={busy}
                checked={settings.route_is_reference}
                onChange={(e) => void toggleSettingFlag('route_is_reference', e.target.checked)}
              />
              <span>{lang === 'mr' ? 'संदर्भ मार्ग (Reference)' : 'Reference Route Only'}</span>
            </label>
          </div>
        </div>

        {/* Editable Reference Distance, Walking Duration & Google Maps Link */}
        <form
          onSubmit={(e) => void handleSaveRouteReferenceMeta(e)}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 bg-stone-50 border border-stone-200 p-3.5"
        >
          <div>
            <label className="block text-[11px] font-semibold text-stone-600 mb-1">
              {t('admin.routeSchedule.distanceLabel')}
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={routeMeta.route_distance_km}
              onChange={(e) => setRouteMeta({ ...routeMeta, route_distance_km: e.target.value })}
              className="w-full min-h-[36px] border border-stone-300 px-2.5 text-xs bg-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-stone-600 mb-1">
              {t('admin.routeSchedule.durationMrLabel')}
            </label>
            <input
              type="text"
              value={routeMeta.route_duration_mr}
              onChange={(e) => setRouteMeta({ ...routeMeta, route_duration_mr: e.target.value })}
              className="w-full min-h-[36px] border border-stone-300 px-2.5 text-xs bg-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-stone-600 mb-1">
              {t('admin.routeSchedule.durationEnLabel')}
            </label>
            <input
              type="text"
              value={routeMeta.route_duration_en}
              onChange={(e) => setRouteMeta({ ...routeMeta, route_duration_en: e.target.value })}
              className="w-full min-h-[36px] border border-stone-300 px-2.5 text-xs bg-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-stone-600 mb-1">
              {t('admin.routeSchedule.googleMapsUrlLabel')}
            </label>
            <input
              type="url"
              value={routeMeta.google_maps_url}
              onChange={(e) => setRouteMeta({ ...routeMeta, google_maps_url: e.target.value })}
              className="w-full min-h-[36px] border border-stone-300 px-2.5 text-xs bg-white"
            />
          </div>
          <div className="md:col-span-2 lg:col-span-4 flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 bg-[#650E1B] px-3.5 py-1.5 text-xs font-semibold text-[#FFF8ED] hover:bg-[#440710] cursor-pointer"
            >
              <Save className="h-3.5 w-3.5 text-[#E87524]" aria-hidden="true" />
              <span>{t('admin.routeSchedule.saveRouteBtn')}</span>
            </button>
          </div>
        </form>

        <div className="divide-y divide-stone-100 border border-stone-200">
          {routeStops.length === 0 ? (
            <p className="p-4 text-sm text-stone-500">{t('admin.routeSchedule.noStops')}</p>
          ) : (
            routeStops.map((stop) => (
              <div key={stop.id} className="p-3.5 flex items-center justify-between gap-4 text-sm">
                <div>
                  <span className="inline-block uppercase text-[10px] font-bold px-2 py-0.5 bg-stone-100 text-stone-700 mr-2">
                    {stop.stop_role}
                  </span>
                  <span className="font-semibold text-[#650E1B]">
                    {lang === 'mr' ? stop.title_mr : stop.title_en}
                  </span>
                  <span className="text-stone-500 ml-2">
                    ({lang === 'mr' ? stop.title_en : stop.title_mr})
                  </span>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {lang === 'mr' ? stop.locality_mr : stop.locality_en}{' '}
                    {stop.estimated_time_en ? `• ${stop.estimated_time_en}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDeleteRow('route_stops', stop.id)}
                  className="text-red-700 p-1.5 hover:bg-red-50 cursor-pointer"
                  aria-label={t('admin.common.delete')}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleAddStop} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
          <select
            aria-label="Stop type"
            value={newStop.stop_role}
            onChange={(e) =>
              setNewStop({
                ...newStop,
                stop_role: e.target.value as 'start' | 'intermediate' | 'destination',
              })
            }
            className="min-h-[38px] border border-stone-300 px-3 text-sm bg-white"
          >
            <option value="start">{lang === 'mr' ? 'प्रारंभ स्थळ (Start)' : 'Start Point'}</option>
            <option value="intermediate">{lang === 'mr' ? 'विसावा / टप्पा (Halt)' : 'Intermediate Stop / Halt'}</option>
            <option value="destination">{lang === 'mr' ? 'गंतव्य स्थळ (Destination)' : 'Destination'}</option>
          </select>
          <input
            type="text"
            required
            placeholder={t('admin.routeSchedule.stopTitleMr')}
            value={newStop.title_mr}
            onChange={(e) => setNewStop({ ...newStop, title_mr: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            required
            placeholder={t('admin.routeSchedule.stopTitleEn')}
            value={newStop.title_en}
            onChange={(e) => setNewStop({ ...newStop, title_en: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            required
            placeholder={lang === 'mr' ? 'विभाग / शहर (मराठी)' : 'Locality (Marathi)'}
            value={newStop.locality_mr}
            onChange={(e) => setNewStop({ ...newStop, locality_mr: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            required
            placeholder={lang === 'mr' ? 'विभाग / शहर (English)' : 'Locality (English)'}
            value={newStop.locality_en}
            onChange={(e) => setNewStop({ ...newStop, locality_en: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            placeholder={t('admin.routeSchedule.stopTimeEn')}
            value={newStop.estimated_time_en}
            onChange={(e) => setNewStop({ ...newStop, estimated_time_en: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <div className="sm:col-span-2 lg:col-span-3">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 bg-[#650E1B] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('admin.routeSchedule.addStopBtn')}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Programme Schedule Management */}
      <section className="bg-white border border-stone-200 p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-3">
          <div>
            <h2 className="text-lg font-bold text-[#650E1B]">{t('admin.routeSchedule.scheduleTitle')}</h2>
            <p className="text-xs text-stone-500">
              {lang === 'mr'
                ? 'वेळापत्रक निश्चित केल्यावरच मुख्य पृष्ठावर दिसेल.'
                : 'Schedule remains hidden behind a coming-soon message until confirmed.'}
            </p>
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              disabled={busy}
              checked={settings.schedule_confirmed}
              onChange={(e) => void toggleSettingFlag('schedule_confirmed', e.target.checked)}
            />
            <span>{lang === 'mr' ? 'वेळापत्रक निश्चित झाले आहे' : 'Programme Schedule Confirmed'}</span>
          </label>
        </div>

        <div className="divide-y divide-stone-100 border border-stone-200">
          {scheduleItems.length === 0 ? (
            <p className="p-4 text-sm text-stone-500">{t('admin.routeSchedule.noSchedule')}</p>
          ) : (
            scheduleItems.map((slot) => (
              <div key={slot.id} className="p-3.5 flex items-center justify-between gap-4 text-sm">
                <div>
                  <span className="font-semibold text-[#B44B09] mr-2">
                    {lang === 'mr' ? slot.time_label_mr : slot.time_label_en}
                  </span>
                  <span className="font-semibold text-[#650E1B]">
                    {lang === 'mr' ? slot.title_mr : slot.title_en}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDeleteRow('event_schedule', slot.id)}
                  className="text-red-700 p-1.5 hover:bg-red-50 cursor-pointer"
                  aria-label={t('admin.common.delete')}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleAddSlot} className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <input
            type="text"
            required
            placeholder={t('admin.routeSchedule.schedTimeMr')}
            value={newSlot.time_label_mr}
            onChange={(e) => setNewSlot({ ...newSlot, time_label_mr: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            required
            placeholder={t('admin.routeSchedule.schedTimeEn')}
            value={newSlot.time_label_en}
            onChange={(e) => setNewSlot({ ...newSlot, time_label_en: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            required
            placeholder={t('admin.routeSchedule.schedTitleMr')}
            value={newSlot.title_mr}
            onChange={(e) => setNewSlot({ ...newSlot, title_mr: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            required
            placeholder={t('admin.routeSchedule.schedTitleEn')}
            value={newSlot.title_en}
            onChange={(e) => setNewSlot({ ...newSlot, title_en: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            placeholder={t('admin.routeSchedule.schedDescMr')}
            value={newSlot.description_mr}
            onChange={(e) => setNewSlot({ ...newSlot, description_mr: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            placeholder={t('admin.routeSchedule.schedDescEn')}
            value={newSlot.description_en}
            onChange={(e) => setNewSlot({ ...newSlot, description_en: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 bg-[#650E1B] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('admin.routeSchedule.addScheduleBtn')}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
