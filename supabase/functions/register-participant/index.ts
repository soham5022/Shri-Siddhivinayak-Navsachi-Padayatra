import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import {
  buildQrPayload,
  generateRegistrationCode,
  generateSecureToken,
  getClientIpHash,
  hashRecoveryPin,
  sha256Hex,
} from '../_shared/crypto.ts';
import {
  type FieldDefinition,
  validateRegistrationSubmission,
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
    const recordEnv = sandboxMode ? 'test' : 'live';

    // Anti-bot honeypot check
    if (typeof body?.honeypot === 'string' && body.honeypot.trim().length > 0) {
      return jsonResponse({ errorCode: 'SUBMISSION_REJECTED' }, 400);
    }

    let actorId: string | null = null;
    let actorRole: string = 'public';

    if (sandboxMode) {
      const authHeader = req.headers.get('Authorization') ?? '';
      const jwt = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      if (!jwt) {
        return jsonResponse({ errorCode: 'UNAUTHORIZED' }, 401);
      }
      const { data: userRes, error: userErr } = await adminClient.auth.getUser(jwt);
      if (userErr || !userRes?.user) {
        return jsonResponse({ errorCode: 'UNAUTHORIZED' }, 401);
      }
      actorId = userRes.user.id;
      const [{ data: roleRow }, { data: profileRow }] = await Promise.all([
        adminClient.from('user_roles').select('role').eq('user_id', actorId).maybeSingle(),
        adminClient.from('profiles').select('is_active').eq('id', actorId).maybeSingle(),
      ]);
      if (
        !roleRow ||
        !['super_admin', 'event_admin'].includes(roleRow.role) ||
        !profileRow?.is_active
      ) {
        return jsonResponse({ errorCode: 'FORBIDDEN' }, 403);
      }
      actorRole = roleRow.role;
    }

    const ipHash = await getClientIpHash(req);
    const { data: rateData, error: rateError } = await adminClient.rpc('check_rate_limit', {
      p_bucket_key: `${sandboxMode ? 'reg_test' : 'reg'}:${ipHash}`,
      p_max_hits: sandboxMode ? 60 : 8,
      p_window_seconds: 900,
    });

    if (!rateError && Array.isArray(rateData) && rateData[0] && rateData[0].allowed === false) {
      return jsonResponse(
        {
          errorCode: 'RATE_LIMITED',
          retryAfterSeconds: rateData[0].retry_after_seconds ?? 60,
        },
        429
      );
    }

    const requestedEventId = typeof body?.eventId === 'string' ? body.eventId.trim() : '';
    let eventQuery = adminClient
      .from('events')
      .select('id, edition_number, title_mr, title_en, edition_label_mr, edition_label_en, event_date, date_confirmed, registration_mode, registration_status, is_published, is_archived, pass_code_prefix');

    if (!sandboxMode) {
      eventQuery = eventQuery.eq('is_published', true).eq('is_archived', false);
    }

    const { data: eventRow, error: eventError } = requestedEventId
      ? await eventQuery.eq('id', requestedEventId).maybeSingle()
      : await eventQuery.eq('is_current', true).maybeSingle();

    if (eventError || !eventRow) {
      return jsonResponse({ errorCode: 'EVENT_NOT_AVAILABLE' }, 404);
    }

    if (sandboxMode) {
      if (eventRow.registration_mode !== 'TEST') {
        return jsonResponse(
          { errorCode: 'SANDBOX_TEST_MODE_REQUIRED', mode: eventRow.registration_mode },
          403
        );
      }
    } else if (eventRow.registration_mode !== 'LIVE' || eventRow.registration_status !== 'open') {
      return jsonResponse(
        {
          errorCode: 'REGISTRATION_CLOSED',
          mode: eventRow.registration_mode,
          status: eventRow.registration_status,
        },
        403
      );
    }

    const [{ data: settingsRow }, { data: fieldRows, error: fieldsError }] = await Promise.all([
      adminClient
        .from('event_settings')
        .select('organizer_name_mr, organizer_name_en, registration_capacity, pass_footer_note_mr, pass_footer_note_en, hero_image_url, foundation_logo_url')
        .eq('event_id', eventRow.id)
        .maybeSingle(),
      adminClient
        .from('registration_fields')
        .select('id, field_key, field_type, label_mr, label_en, options, is_required, is_enabled, validation_rules')
        .eq('event_id', eventRow.id)
        .eq('is_enabled', true)
        .order('display_order', { ascending: true }),
    ]);

    if (fieldsError || !fieldRows) {
      return jsonResponse({ errorCode: 'FORM_SCHEMA_ERROR' }, 500);
    }

    if (!sandboxMode && settingsRow?.registration_capacity && settingsRow.registration_capacity > 0) {
      const { count } = await adminClient
        .from('participants')
        .select('id', { count: 'exact', head: true })
        .eq('event_id', eventRow.id)
        .eq('record_environment', 'live')
        .neq('status', 'cancelled');

      if (typeof count === 'number' && count >= settingsRow.registration_capacity) {
        return jsonResponse({ errorCode: 'CAPACITY_REACHED' }, 409);
      }
    }

    const values = (body?.values && typeof body.values === 'object' ? body.values : {}) as Record<string, unknown>;
    const languagePref = body?.language === 'en' ? 'en' : 'mr';

    const validation = validateRegistrationSubmission(
      fieldRows as FieldDefinition[],
      values,
      body?.recoveryPin,
      body?.consentAccepted,
      {
        guardianName: body?.guardianName,
        guardianMobile: body?.guardianMobile,
        guardianConsent: body?.guardianConsent,
      }
    );

    if (!validation.valid) {
      return jsonResponse({ errorCode: 'VALIDATION_FAILED', errors: validation.errors }, 400);
    }

    // Check duplicate active registration within this annual edition AND environment
    const { data: existingParticipant } = await adminClient
      .from('participants')
      .select('id')
      .eq('event_id', eventRow.id)
      .eq('record_environment', recordEnv)
      .eq('mobile_number', validation.normalizedCore.mobileNumber)
      .neq('status', 'cancelled')
      .maybeSingle();

    if (existingParticipant) {
      return jsonResponse({ errorCode: 'DUPLICATE_REGISTRATION' }, 409);
    }

    const { salt, hash } = await hashRecoveryPin(String(body.recoveryPin));
    const rawToken = generateSecureToken(32);
    const tokenHash = await sha256Hex(rawToken);
    const { data: seqCode, error: seqErr } = await adminClient.rpc('next_registration_code', {
      p_event_id: eventRow.id,
      p_environment: recordEnv,
    });
    const registrationCode =
      !seqErr && typeof seqCode === 'string' && seqCode
        ? seqCode
        : `${recordEnv === 'test' ? 'TEST-' : ''}${generateRegistrationCode(eventRow.pass_code_prefix)}`;

    const { data: insertedParticipant, error: insertError } = await adminClient
      .from('participants')
      .insert({
        event_id: eventRow.id,
        record_environment: recordEnv,
        registration_code: registrationCode,
        full_name: validation.normalizedCore.fullName,
        mobile_number: validation.normalizedCore.mobileNumber,
        email: validation.normalizedCore.email,
        locality: validation.normalizedCore.locality,
        age: validation.normalizedCore.age,
        age_group: validation.normalizedCore.ageGroup,
        gender: validation.normalizedCore.gender,
        address: validation.normalizedCore.address,
        emergency_contact: validation.normalizedCore.emergencyContact,
        is_minor: validation.normalizedCore.isMinor,
        guardian_name: validation.normalizedCore.guardianName,
        guardian_mobile: validation.normalizedCore.guardianMobile,
        guardian_consent: validation.normalizedCore.guardianConsent,
        status: 'confirmed',
        consent_accepted: true,
        recovery_pin_hash: hash,
        recovery_pin_salt: salt,
        language_preference: languagePref,
        registered_ip_hash: ipHash,
      })
      .select('id, registration_code, full_name, status, record_environment, created_at')
      .single();

    if (insertError || !insertedParticipant) {
      if (insertError?.code === '23505') {
        return jsonResponse({ errorCode: 'DUPLICATE_REGISTRATION' }, 409);
      }
      return jsonResponse({ errorCode: 'REGISTRATION_INSERT_FAILED' }, 500);
    }

    if (validation.cleanResponses.length > 0) {
      await adminClient.from('participant_responses').insert(
        validation.cleanResponses.map((r) => ({
          event_id: eventRow.id,
          participant_id: insertedParticipant.id,
          field_id: r.fieldId,
          field_key: r.fieldKey,
          response_value: r.value,
        }))
      );
    }

    const { error: passError } = await adminClient.from('digital_passes').insert({
      event_id: eventRow.id,
      participant_id: insertedParticipant.id,
      record_environment: recordEnv,
      registration_code: insertedParticipant.registration_code,
      token_hash: tokenHash,
      pass_status: 'active',
    });

    if (passError) {
      await adminClient.from('participants').delete().eq('id', insertedParticipant.id);
      return jsonResponse({ errorCode: 'PASS_GENERATION_FAILED' }, 500);
    }

    await adminClient.from('audit_logs').insert({
      event_id: eventRow.id,
      actor_id: actorId,
      actor_role: actorRole,
      action: sandboxMode ? 'sandbox_test_participant_registered' : 'participant_registered',
      entity_type: 'participants',
      entity_id: insertedParticipant.id,
      details: {
        registration_code: insertedParticipant.registration_code,
        record_environment: recordEnv,
      },
    });

    // Non-blocking background dispatch for Google Sheets outbox sync (never fails registration)
    const dispatchSync = fetch(`${supabaseUrl}/functions/v1/google-sheets-sync`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${serviceRoleKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ action: 'process_queue', eventId: eventRow.id }),
    }).catch(() => undefined);

    const edgeRuntime = (globalThis as { EdgeRuntime?: { waitUntil?: (p: Promise<unknown>) => void } })
      .EdgeRuntime;
    if (edgeRuntime?.waitUntil) {
      edgeRuntime.waitUntil(dispatchSync);
    }

    return jsonResponse(
      {
        pass: {
          registrationCode: insertedParticipant.registration_code,
          recordEnvironment: recordEnv,
          qrPayload: buildQrPayload(rawToken),
          participantName: insertedParticipant.full_name,
          status: insertedParticipant.status,
          passStatus: 'active',
          issuedAt: insertedParticipant.created_at,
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
      },
      201
    );
  } catch {
    return jsonResponse({ errorCode: 'INTERNAL_ERROR' }, 500);
  }
});
