import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import {
  buildQrPayload,
  constantTimeEqual,
  generateSecureToken,
  getClientIpHash,
  hashRecoveryPin,
  sha256Hex,
} from '../_shared/crypto.ts';
import {
  isValidIndianMobile,
  isValidRecoveryPin,
  normalizeIndianMobile,
} from '../_shared/validation.ts';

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

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const body = await req.json();
    const sandboxMode = body?.sandboxMode === true;

    if (sandboxMode) {
      const authHeader = req.headers.get('Authorization') ?? '';
      const jwt = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      if (!jwt) return jsonResponse({ errorCode: 'UNAUTHORIZED' }, 401);
      const { data: uRes, error: uErr } = await adminClient.auth.getUser(jwt);
      if (uErr || !uRes?.user) return jsonResponse({ errorCode: 'UNAUTHORIZED' }, 401);
      const [{ data: rRow }, { data: pRow }] = await Promise.all([
        adminClient.from('user_roles').select('role').eq('user_id', uRes.user.id).maybeSingle(),
        adminClient.from('profiles').select('is_active').eq('id', uRes.user.id).maybeSingle(),
      ]);
      if (!rRow || !['super_admin', 'event_admin'].includes(rRow.role) || !pRow?.is_active) {
        return jsonResponse({ errorCode: 'FORBIDDEN' }, 403);
      }
    }

    const mobile = normalizeIndianMobile(body?.mobileNumber);
    const recoveryPin = typeof body?.recoveryPin === 'string' ? body.recoveryPin.trim() : '';
    const registrationCodeInput =
      typeof body?.registrationCode === 'string' ? body.registrationCode.trim().toUpperCase() : '';
    const fullNameInput =
      typeof body?.fullName === 'string' ? body.fullName.trim().toLowerCase().replace(/\s+/g, ' ') : '';

    if (!isValidIndianMobile(mobile) || !isValidRecoveryPin(recoveryPin) || (!registrationCodeInput && !fullNameInput)) {
      return jsonResponse({ errorCode: 'INVALID_RECOVERY_INPUT' }, 400);
    }

    const ipHash = await getClientIpHash(req);
    const [{ data: ipLimit }, { data: mobileLimit }] = await Promise.all([
      adminClient.rpc('check_rate_limit', {
        p_bucket_key: `rec_ip:${ipHash}`,
        p_max_hits: 10,
        p_window_seconds: 900,
      }),
      adminClient.rpc('check_rate_limit', {
        p_bucket_key: `rec_mob:${mobile}`,
        p_max_hits: 5,
        p_window_seconds: 900,
      }),
    ]);

    if (
      (Array.isArray(ipLimit) && ipLimit[0]?.allowed === false) ||
      (Array.isArray(mobileLimit) && mobileLimit[0]?.allowed === false)
    ) {
      return jsonResponse({ errorCode: 'RATE_LIMITED', retryAfterSeconds: 300 }, 429);
    }

    const requestedEventId = typeof body?.eventId === 'string' ? body.eventId.trim() : '';
    let eventQuery = adminClient
      .from('events')
      .select('id, edition_number, title_mr, title_en, edition_label_mr, edition_label_en, event_date, date_confirmed, is_published');

    if (!sandboxMode) {
      eventQuery = eventQuery.eq('is_published', true);
    }

    const { data: eventRow } = requestedEventId
      ? await eventQuery.eq('id', requestedEventId).maybeSingle()
      : await eventQuery.eq('is_current', true).maybeSingle();

    if (!eventRow) {
      return jsonResponse({ errorCode: 'EVENT_NOT_AVAILABLE' }, 404);
    }

    const { data: participant } = await adminClient
      .from('participants')
      .select('id, event_id, registration_code, full_name, status, record_environment, recovery_pin_hash, recovery_pin_salt, created_at')
      .eq('event_id', eventRow.id)
      .eq('record_environment', sandboxMode ? 'test' : 'live')
      .eq('mobile_number', mobile)
      .neq('status', 'cancelled')
      .maybeSingle();

    if (!participant) {
      return jsonResponse({ errorCode: 'VERIFICATION_FAILED' }, 401);
    }

    const { hash: computedPinHash } = await hashRecoveryPin(recoveryPin, participant.recovery_pin_salt);
    const pinMatches = constantTimeEqual(computedPinHash, participant.recovery_pin_hash);

    const normalizedStoredName = participant.full_name.trim().toLowerCase().replace(/\s+/g, ' ');
    const ownershipMatches = registrationCodeInput
      ? constantTimeEqual(registrationCodeInput, participant.registration_code.toUpperCase())
      : constantTimeEqual(fullNameInput, normalizedStoredName);

    if (!pinMatches || !ownershipMatches) {
      return jsonResponse({ errorCode: 'VERIFICATION_FAILED' }, 401);
    }

    const { data: passRow } = await adminClient
      .from('digital_passes')
      .select('id, pass_status, reissued_count')
      .eq('participant_id', participant.id)
      .maybeSingle();

    if (!passRow || passRow.pass_status !== 'active') {
      return jsonResponse({ errorCode: 'PASS_REVOKED' }, 403);
    }

    // Rotate cryptographic token on recovery so lost screenshots cannot remain valid
    const freshToken = generateSecureToken(32);
    const freshTokenHash = await sha256Hex(freshToken);
    const nowIso = new Date().toISOString();

    const { error: updatePassError } = await adminClient
      .from('digital_passes')
      .update({
        token_hash: freshTokenHash,
        reissued_count: (passRow.reissued_count ?? 0) + 1,
        last_issued_at: nowIso,
      })
      .eq('id', passRow.id);

    if (updatePassError) {
      return jsonResponse({ errorCode: 'RECOVERY_UPDATE_FAILED' }, 500);
    }

    const { data: settingsRow } = await adminClient
      .from('event_settings')
      .select('organizer_name_mr, organizer_name_en, pass_footer_note_mr, pass_footer_note_en')
      .eq('event_id', eventRow.id)
      .maybeSingle();

    await adminClient.from('audit_logs').insert({
      event_id: eventRow.id,
      actor_id: null,
      actor_role: 'public',
      action: 'pass_recovered',
      entity_type: 'digital_passes',
      entity_id: passRow.id,
      details: { registration_code: participant.registration_code },
    });

    let resolvedFullName = participant.full_name;
    if (resolvedFullName.includes('@')) {
      const { data: respNameRow } = await adminClient
        .from('participant_responses')
        .select('response_value')
        .eq('participant_id', participant.id)
        .eq('field_key', 'full_name')
        .maybeSingle();
      if (respNameRow?.response_value && !respNameRow.response_value.includes('@')) {
        resolvedFullName = respNameRow.response_value;
      }
    }

    return jsonResponse({
      pass: {
        registrationCode: participant.registration_code,
        recordEnvironment: participant.record_environment ?? (sandboxMode ? 'test' : 'live'),
        qrPayload: buildQrPayload(freshToken),
        participantName: resolvedFullName,
        status: participant.status,
        passStatus: passRow.pass_status,
        issuedAt: nowIso,
        eventId: eventRow.id,
        editionNumber: eventRow.edition_number ?? 21,
        eventTitleMr: eventRow.title_mr,
        eventTitleEn: eventRow.title_en,
        editionLabelMr: eventRow.edition_label_mr,
        editionLabelEn: eventRow.edition_label_en,
        eventDate: eventRow.event_date,
        dateConfirmed: eventRow.date_confirmed,
        organizerNameMr: settingsRow?.organizer_name_mr ?? 'अपना फाउंडेशन, ऐरोली आयोजित (रजि.)',
        organizerNameEn: settingsRow?.organizer_name_en ?? 'Apna Foundation, Airoli (Registered)',
        footerNoteMr: settingsRow?.pass_footer_note_mr ?? null,
        footerNoteEn: settingsRow?.pass_footer_note_en ?? null,
      },
    });
  } catch {
    return jsonResponse({ errorCode: 'INTERNAL_ERROR' }, 500);
  }
});
