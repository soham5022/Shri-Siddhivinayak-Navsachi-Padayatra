import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { extractTokenFromQrPayload, sha256Hex } from '../_shared/crypto.ts';

type VolunteerAction = 'verify' | 'checkin' | 'distribute_badge' | 'distribute_coupon';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ errorCode: 'METHOD_NOT_ALLOWED' }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ errorCode: 'SERVER_MISCONFIGURED' }, 500);
    }

    const authHeader = req.headers.get('Authorization') ?? '';
    const jwt = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!jwt) {
      return jsonResponse({ errorCode: 'UNAUTHORIZED' }, 401);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: userResult, error: userError } = await adminClient.auth.getUser(jwt);
    if (userError || !userResult?.user) {
      return jsonResponse({ errorCode: 'UNAUTHORIZED' }, 401);
    }

    const staffUserId = userResult.user.id;
    const [{ data: roleRow }, { data: profileRow }] = await Promise.all([
      adminClient.from('user_roles').select('role').eq('user_id', staffUserId).maybeSingle(),
      adminClient
        .from('profiles')
        .select('is_active, assigned_checkpoint')
        .eq('id', staffUserId)
        .maybeSingle(),
    ]);

    if (!roleRow || !['super_admin', 'event_admin', 'volunteer'].includes(roleRow.role) || !profileRow?.is_active) {
      return jsonResponse({ errorCode: 'FORBIDDEN' }, 403);
    }

    const body = await req.json();
    const scanMode = body?.scanMode === 'test' ? 'test' : 'live';

    if (scanMode === 'test' && !['super_admin', 'event_admin'].includes(roleRow.role)) {
      return jsonResponse({ errorCode: 'FORBIDDEN' }, 403);
    }

    const action = (body?.action ?? 'verify') as VolunteerAction;
    if (!['verify', 'checkin', 'distribute_badge', 'distribute_coupon'].includes(action)) {
      return jsonResponse({ errorCode: 'INVALID_ACTION' }, 400);
    }

    const eventId = typeof body?.eventId === 'string' ? body.eventId.trim() : '';
    if (!eventId) {
      return jsonResponse({ errorCode: 'EVENT_REQUIRED' }, 400);
    }

    const qrInput = typeof body?.qrPayload === 'string' ? body.qrPayload : '';
    const manualCode =
      typeof body?.registrationCode === 'string' ? body.registrationCode.trim().toUpperCase() : '';

    let passRow: {
      id: string;
      event_id: string;
      participant_id: string;
      registration_code: string;
      pass_status: string;
      record_environment: 'live' | 'test';
    } | null = null;

    if (qrInput) {
      const token = extractTokenFromQrPayload(qrInput);
      if (!token) {
        return jsonResponse({ errorCode: 'INVALID_QR_FORMAT' }, 400);
      }
      const tokenHash = await sha256Hex(token);
      const { data } = await adminClient
        .from('digital_passes')
        .select('id, event_id, participant_id, registration_code, pass_status, record_environment')
        .eq('token_hash', tokenHash)
        .maybeSingle();
      passRow = data as typeof passRow;
    } else if (manualCode) {
      const { data } = await adminClient
        .from('digital_passes')
        .select('id, event_id, participant_id, registration_code, pass_status, record_environment')
        .eq('registration_code', manualCode)
        .maybeSingle();
      passRow = data as typeof passRow;
    } else {
      return jsonResponse({ errorCode: 'SCAN_INPUT_REQUIRED' }, 400);
    }

    if (!passRow) {
      return jsonResponse({ errorCode: 'PASS_NOT_FOUND' }, 404);
    }

    if (passRow.event_id !== eventId) {
      return jsonResponse({ errorCode: 'WRONG_EDITION_PASS' }, 409);
    }

    if (scanMode === 'live' && passRow.record_environment === 'test') {
      return jsonResponse({ errorCode: 'TEST_PASS_REJECTED_ON_PRODUCTION' }, 403);
    }
    if (scanMode === 'test' && passRow.record_environment !== 'test') {
      return jsonResponse({ errorCode: 'PRODUCTION_PASS_REJECTED_IN_SANDBOX' }, 403);
    }

    const [{ data: participant }, { data: settings }, { data: existingAttendance }, { data: existingDist }] =
      await Promise.all([
        adminClient
          .from('participants')
          .select('id, full_name, registration_code, status, record_environment')
          .eq('id', passRow.participant_id)
          .single(),
        adminClient
          .from('event_settings')
          .select('badge_enabled, coupon_enabled')
          .eq('event_id', eventId)
          .maybeSingle(),
        adminClient
          .from('attendance')
          .select('id, checked_in_at, checkpoint_name')
          .eq('participant_id', passRow.participant_id)
          .maybeSingle(),
        adminClient
          .from('distributions')
          .select('id, item_type, distributed_at')
          .eq('participant_id', passRow.participant_id),
      ]);

    if (!participant) {
      return jsonResponse({ errorCode: 'PARTICIPANT_NOT_FOUND' }, 404);
    }

    const badgeRow = existingDist?.find((d) => d.item_type === 'badge') ?? null;
    const couponRow = existingDist?.find((d) => d.item_type === 'coupon') ?? null;

    const buildSummary = (overrides?: {
      checkedInAt?: string | null;
      badgeDistributedAt?: string | null;
      couponDistributedAt?: string | null;
    }) => ({
      participantId: participant.id,
      registrationCode: participant.registration_code,
      recordEnvironment: passRow!.record_environment,
      fullName: participant.full_name,
      participantStatus: participant.status,
      passStatus: passRow!.pass_status,
      checkedIn: Boolean(overrides?.checkedInAt ?? existingAttendance?.checked_in_at),
      checkedInAt: overrides?.checkedInAt ?? existingAttendance?.checked_in_at ?? null,
      badgeEnabled: settings?.badge_enabled ?? true,
      badgeDistributed: Boolean(overrides?.badgeDistributedAt ?? badgeRow?.distributed_at),
      badgeDistributedAt: overrides?.badgeDistributedAt ?? badgeRow?.distributed_at ?? null,
      couponEnabled: settings?.coupon_enabled ?? true,
      couponDistributed: Boolean(overrides?.couponDistributedAt ?? couponRow?.distributed_at),
      couponDistributedAt: overrides?.couponDistributedAt ?? couponRow?.distributed_at ?? null,
    });

    if (action === 'verify') {
      return jsonResponse({ verification: buildSummary() });
    }

    if (participant.status !== 'confirmed' || passRow.pass_status !== 'active') {
      return jsonResponse(
        { errorCode: 'PASS_NOT_ELIGIBLE', verification: buildSummary() },
        403
      );
    }

    if (action === 'checkin') {
      if (existingAttendance) {
        return jsonResponse(
          { errorCode: 'ALREADY_CHECKED_IN', verification: buildSummary() },
          409
        );
      }

      const checkpoint =
        typeof body?.checkpointName === 'string' && body.checkpointName.trim()
          ? body.checkpointName.trim()
          : profileRow.assigned_checkpoint || 'start_gate';

      const { data: insertedAtt, error: attErr } = await adminClient
        .from('attendance')
        .insert({
          event_id: eventId,
          participant_id: participant.id,
          record_environment: passRow.record_environment,
          checked_in_by: staffUserId,
          checkpoint_name: checkpoint,
        })
        .select('checked_in_at')
        .single();

      if (attErr) {
        if (attErr.code === '23505') {
          return jsonResponse(
            { errorCode: 'ALREADY_CHECKED_IN', verification: buildSummary() },
            409
          );
        }
        return jsonResponse({ errorCode: 'CHECKIN_FAILED' }, 500);
      }

      await adminClient.from('audit_logs').insert({
        event_id: eventId,
        actor_id: staffUserId,
        actor_role: roleRow.role,
        action: 'attendance_recorded',
        entity_type: 'attendance',
        entity_id: participant.id,
        details: { registration_code: participant.registration_code, checkpoint },
      });

      const dispatchSync = fetch(`${supabaseUrl}/functions/v1/google-sheets-sync`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${serviceRoleKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'process_queue', eventId }),
      }).catch(() => undefined);
      const edgeRuntime = (globalThis as { EdgeRuntime?: { waitUntil?: (p: Promise<unknown>) => void } })
        .EdgeRuntime;
      if (edgeRuntime?.waitUntil) edgeRuntime.waitUntil(dispatchSync);

      return jsonResponse({
        actionCompleted: 'checkin',
        verification: buildSummary({ checkedInAt: insertedAtt.checked_in_at }),
      });
    }

    const itemType = action === 'distribute_badge' ? 'badge' : 'coupon';
    const featureEnabled =
      itemType === 'badge' ? (settings?.badge_enabled ?? true) : (settings?.coupon_enabled ?? true);

    if (!featureEnabled) {
      return jsonResponse({ errorCode: 'DISTRIBUTION_DISABLED', verification: buildSummary() }, 403);
    }

    const existingItem = itemType === 'badge' ? badgeRow : couponRow;
    if (existingItem) {
      return jsonResponse(
        { errorCode: 'ALREADY_DISTRIBUTED', itemType, verification: buildSummary() },
        409
      );
    }

    const { data: insertedDist, error: distErr } = await adminClient
      .from('distributions')
      .insert({
        event_id: eventId,
        participant_id: participant.id,
        record_environment: passRow.record_environment,
        item_type: itemType,
        distributed_by: staffUserId,
      })
      .select('distributed_at')
      .single();

    if (distErr) {
      if (distErr.code === '23505') {
        return jsonResponse(
          { errorCode: 'ALREADY_DISTRIBUTED', itemType, verification: buildSummary() },
          409
        );
      }
      return jsonResponse({ errorCode: 'DISTRIBUTION_FAILED' }, 500);
    }

    await adminClient.from('audit_logs').insert({
      event_id: eventId,
      actor_id: staffUserId,
      actor_role: roleRow.role,
      action: `${itemType}_distributed`,
      entity_type: 'distributions',
      entity_id: participant.id,
      details: { registration_code: participant.registration_code, item_type: itemType },
    });

    const dispatchSync = fetch(`${supabaseUrl}/functions/v1/google-sheets-sync`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${serviceRoleKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ action: 'process_queue', eventId }),
    }).catch(() => undefined);
    const edgeRuntime = (globalThis as { EdgeRuntime?: { waitUntil?: (p: Promise<unknown>) => void } })
      .EdgeRuntime;
    if (edgeRuntime?.waitUntil) edgeRuntime.waitUntil(dispatchSync);

    return jsonResponse({
      actionCompleted: action,
      verification: buildSummary(
        itemType === 'badge'
          ? { badgeDistributedAt: insertedDist.distributed_at }
          : { couponDistributedAt: insertedDist.distributed_at }
      ),
    });
  } catch {
    return jsonResponse({ errorCode: 'INTERNAL_ERROR' }, 500);
  }
});
