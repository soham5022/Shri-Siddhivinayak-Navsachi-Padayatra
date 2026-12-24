import { invokeEdgeFunction, supabase } from '../lib/supabase';
import type { EventEdition, VolunteerVerificationResult } from '../types/database';

export async function fetchVolunteerEvents(): Promise<EventEdition[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .eq('is_archived', false)
    .order('is_current', { ascending: false })
    .order('edition_year', { ascending: false });

  if (error) throw error;
  return (data ?? []) as EventEdition[];
}

export async function performVolunteerScanAction(params: {
  action: 'verify' | 'checkin' | 'distribute_badge' | 'distribute_coupon';
  eventId: string;
  qrPayload?: string;
  registrationCode?: string;
  checkpointName?: string;
  scanMode?: 'live' | 'test';
  accessToken: string;
}) {
  return invokeEdgeFunction<{
    actionCompleted?: string;
    verification: VolunteerVerificationResult;
  }>(
    'volunteer-scan',
    {
      action: params.action,
      eventId: params.eventId,
      qrPayload: params.qrPayload,
      registrationCode: params.registrationCode,
      checkpointName: params.checkpointName,
      scanMode: params.scanMode ?? 'live',
    },
    params.accessToken
  );
}

export async function fetchMyVolunteerActivity(eventId: string, userId: string) {
  if (!supabase) {
    return { checkInsCount: 0, badgesCount: 0, couponsCount: 0 };
  }

  const [attRes, badgeRes, couponRes] = await Promise.all([
    supabase
      .from('attendance')
      .select('id', { count: 'exact', head: true })
      .eq('event_id', eventId)
      .eq('record_environment', 'live')
      .eq('checked_in_by', userId),
    supabase
      .from('distributions')
      .select('id', { count: 'exact', head: true })
      .eq('event_id', eventId)
      .eq('record_environment', 'live')
      .eq('distributed_by', userId)
      .eq('item_type', 'badge'),
    supabase
      .from('distributions')
      .select('id', { count: 'exact', head: true })
      .eq('event_id', eventId)
      .eq('record_environment', 'live')
      .eq('distributed_by', userId)
      .eq('item_type', 'coupon'),
  ]);

  return {
    checkInsCount: attRes.count ?? 0,
    badgesCount: badgeRes.count ?? 0,
    couponsCount: couponRes.count ?? 0,
  };
}
