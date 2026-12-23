import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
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
  const [busy, setBusy] = useState(false);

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
    try {
      await upsertEventSettings(eventId, { [key]: value });
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleAddStop = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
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
    } finally {
      setBusy(false);
    }
  };

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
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
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Route Management */}
      <section className="bg-white border border-stone-200 p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-3">
          <div>
            <h2 className="text-lg font-bold text-[#650E1B]">Route Management</h2>
            <p className="text-xs text-stone-500">
              Keep Route Confirmed unchecked until the official route for this edition is finalized.
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-xs font-semibold">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                disabled={busy}
                checked={settings.route_confirmed}
                onChange={(e) => void toggleSettingFlag('route_confirmed', e.target.checked)}
              />
              <span>Official Route Confirmed</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                disabled={busy}
                checked={settings.route_is_reference}
                onChange={(e) => void toggleSettingFlag('route_is_reference', e.target.checked)}
              />
              <span>Mark as Reference Route</span>
            </label>
          </div>
        </div>

        <div className="divide-y divide-stone-100 border border-stone-200">
          {routeStops.map((stop) => (
            <div key={stop.id} className="p-3.5 flex items-center justify-between gap-4 text-sm">
              <div>
                <span className="inline-block uppercase text-[10px] font-bold px-2 py-0.5 bg-stone-100 text-stone-700 mr-2">
                  {stop.stop_role}
                </span>
                <span className="font-semibold text-[#650E1B]">{stop.title_en}</span>
                <span className="text-stone-500 ml-2">({stop.title_mr})</span>
                <p className="text-xs text-stone-500 mt-0.5">
                  {stop.locality_en} {stop.estimated_time_en ? `• ${stop.estimated_time_en}` : ''}
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => void deleteEditionRow('route_stops', eventId, stop.id).then(onRefresh)}
                className="text-red-700 p-1.5 hover:bg-red-50 cursor-pointer"
                aria-label="Delete route stop"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddStop} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
          <select
            value={newStop.stop_role}
            onChange={(e) =>
              setNewStop({
                ...newStop,
                stop_role: e.target.value as 'start' | 'intermediate' | 'destination',
              })
            }
            className="min-h-[38px] border border-stone-300 px-3 text-sm bg-white"
          >
            <option value="start">Start Point</option>
            <option value="intermediate">Intermediate Stop / Halt</option>
            <option value="destination">Destination</option>
          </select>
          <input
            type="text"
            required
            placeholder="Title (Marathi)"
            value={newStop.title_mr}
            onChange={(e) => setNewStop({ ...newStop, title_mr: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Title (English)"
            value={newStop.title_en}
            onChange={(e) => setNewStop({ ...newStop, title_en: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Locality (Marathi)"
            value={newStop.locality_mr}
            onChange={(e) => setNewStop({ ...newStop, locality_mr: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Locality (English)"
            value={newStop.locality_en}
            onChange={(e) => setNewStop({ ...newStop, locality_en: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            placeholder="Est. Time (English, optional)"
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
              <Plus className="h-3.5 w-3.5" />
              <span>Add Route Stop</span>
            </button>
          </div>
        </form>
      </section>

      {/* Programme Schedule Management */}
      <section className="bg-white border border-stone-200 p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-3">
          <div>
            <h2 className="text-lg font-bold text-[#650E1B]">Programme Schedule</h2>
            <p className="text-xs text-stone-500">
              Schedule remains hidden behind a coming-soon message until Schedule Confirmed is enabled.
            </p>
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              disabled={busy}
              checked={settings.schedule_confirmed}
              onChange={(e) => void toggleSettingFlag('schedule_confirmed', e.target.checked)}
            />
            <span>Programme Schedule Confirmed</span>
          </label>
        </div>

        <div className="divide-y divide-stone-100 border border-stone-200">
          {scheduleItems.length === 0 ? (
            <p className="p-4 text-sm text-stone-500">No schedule items added yet.</p>
          ) : (
            scheduleItems.map((slot) => (
              <div key={slot.id} className="p-3.5 flex items-center justify-between gap-4 text-sm">
                <div>
                  <span className="font-semibold text-[#E87524] mr-2">{slot.time_label_en}</span>
                  <span className="font-semibold text-[#650E1B]">{slot.title_en}</span>
                  <span className="text-stone-500 ml-2">({slot.title_mr})</span>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void deleteEditionRow('event_schedule', eventId, slot.id).then(onRefresh)
                  }
                  className="text-red-700 p-1.5 hover:bg-red-50 cursor-pointer"
                  aria-label="Delete schedule slot"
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
            placeholder="Time Label (Marathi, e.g. पहाटे ४:३० वा.)"
            value={newSlot.time_label_mr}
            onChange={(e) => setNewSlot({ ...newSlot, time_label_mr: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Time Label (English, e.g. 4:30 AM)"
            value={newSlot.time_label_en}
            onChange={(e) => setNewSlot({ ...newSlot, time_label_en: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Slot Title (Marathi)"
            value={newSlot.title_mr}
            onChange={(e) => setNewSlot({ ...newSlot, title_mr: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Slot Title (English)"
            value={newSlot.title_en}
            onChange={(e) => setNewSlot({ ...newSlot, title_en: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            placeholder="Description (Marathi, optional)"
            value={newSlot.description_mr}
            onChange={(e) => setNewSlot({ ...newSlot, description_mr: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            placeholder="Description (English, optional)"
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
              <Plus className="h-3.5 w-3.5" />
              <span>Add Schedule Slot</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
