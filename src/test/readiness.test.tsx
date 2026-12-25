import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import i18n from '../i18n';
import { evaluateEventReadiness } from '../lib/readiness';
import { buildFallbackBundle } from '../services/publicEventService';
import { AdminReadinessTab } from '../components/admin/AdminReadinessTab';
import { AdminEditionsTab } from '../components/admin/AdminEditionsTab';
import type { RegistrationFieldConfig, StaffWithRole } from '../types/database';

function makeField(key: string, required = true): RegistrationFieldConfig {
  const now = new Date().toISOString();
  return {
    id: `f-${key}`,
    event_id: 'ev-1',
    field_key: key,
    field_type: key === 'mobile_number' ? 'tel' : 'text',
    label_mr: key,
    label_en: key,
    placeholder_mr: null,
    placeholder_en: null,
    help_text_mr: null,
    help_text_en: null,
    options: [],
    validation_rules: {},
    is_required: required,
    is_enabled: true,
    is_system: true,
    display_order: 1,
    created_at: now,
    updated_at: now,
  };
}

describe('Event Readiness Safeguards & Role Boundaries', () => {
  it('blocks registration activation when essential event configuration is missing', () => {
    const fallback = buildFallbackBundle();
    const incompleteSummary = evaluateEventReadiness({
      event: fallback.event,
      settings: fallback.settings,
      routeStops: fallback.routeStops,
      scheduleItems: [],
      fields: [],
      guidelines: [],
      staff: [],
    });

    expect(incompleteSummary.canOpenRegistration).toBe(false);
    expect(incompleteSummary.missingEssentialKeys).toContain('eventDate');
    expect(incompleteSummary.missingEssentialKeys).toContain('officialRoute');
    expect(incompleteSummary.missingEssentialKeys).toContain('registrationForm');
    expect(incompleteSummary.items).toHaveLength(9);
  });

  it('allows opening registration once all 6 essential requirements and publishing are complete', () => {
    const fallback = buildFallbackBundle();
    const readyEvent = {
      ...fallback.event,
      date_confirmed: true,
      event_date: '2027-02-15T05:00:00.000Z',
      is_published: true,
      is_archived: false,
    };
    const readySettings = {
      ...fallback.settings,
      route_confirmed: true,
      contact_phone: '+91 9820000000',
      privacy_notice_mr: 'सूचना',
      privacy_notice_en: 'Notice',
    };
    const staff: StaffWithRole[] = [
      {
        id: 'v-1',
        full_name: 'Sevak 1',
        email: 'sevak@example.org',
        phone: null,
        assigned_checkpoint: 'Gate 1',
        is_active: true,
        role: 'volunteer',
        created_at: '',
        updated_at: '',
      },
    ];

    const summary = evaluateEventReadiness({
      event: readyEvent,
      settings: readySettings,
      routeStops: fallback.routeStops,
      scheduleItems: [],
      fields: [makeField('full_name'), makeField('mobile_number')],
      guidelines: [],
      staff,
    });

    expect(summary.essentialCompletedCount).toBe(6);
    expect(summary.essentialTotalCount).toBe(6);
    expect(summary.canOpenRegistration).toBe(true);
    expect(summary.missingEssentialKeys).toHaveLength(0);
  });

  it('renders Event Readiness checklist in AdminReadinessTab and shows pending safeguards', async () => {
    await i18n.changeLanguage('en');
    const fallback = buildFallbackBundle();
    const readiness = evaluateEventReadiness({
      event: fallback.event,
      settings: fallback.settings,
      routeStops: fallback.routeStops,
      scheduleItems: [],
      fields: [],
      guidelines: [],
      staff: [],
    });
    const onNavigate = vi.fn();

    render(
      <AdminReadinessTab
        event={fallback.event}
        settings={fallback.settings}
        readiness={readiness}
        onNavigateTab={onNavigate}
        onRefresh={async () => {}}
      />
    );

    expect(screen.getByText(/Event Readiness Checklist/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Public Registration Blocked Until Essential Items Complete/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Official Event Date & Start Time/i)).toBeInTheDocument();
    expect(screen.getByText(/End-to-End Registration Test Verified/i)).toBeInTheDocument();
    expect(screen.queryByText(/Volunteer QR Verification Test Verified/i)).toBeNull();
  });

  it('disables opening registration in AdminEditionsTab when readiness is incomplete and restricts edition creation to Super Admin', async () => {
    await i18n.changeLanguage('en');
    const fallback = buildFallbackBundle();

    render(
      <AdminEditionsTab
        events={[fallback.event]}
        selectedEventId={fallback.event.id}
        isSuperAdmin={false}
        canOpenSelected={false}
        onSelectEvent={() => {}}
        onRefreshEvents={async () => {}}
      />
    );

    expect(screen.getByText(/Only Super Administrators can create/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /New Annual Edition/i })).toBeNull();
    const openOpt = screen.getByRole('option', { name: /Reg: Open/i }) as HTMLOptionElement;
    expect(openOpt.disabled).toBe(true);
  });
});
