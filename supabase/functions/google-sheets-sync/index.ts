import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import {
  computeBackoffSeconds,
  ensureHeaderRow,
  ensureWorksheetsExist,
  formatPhoneAsSheetText,
  formatTimestampIst,
  getColumnARowIndexMap,
  mintGoogleAccessToken,
  sanitizeSheetCell,
  sanitizeSyncErrorMessage,
  upsertSheetRowByCode,
  writeSummarySheet,
} from '../_shared/googleSheets.ts';

type SyncAction =
  | 'test_connection'
  | 'sync_now'
  | 'process_queue'
  | 'retry_failed'
  | 'reconcile';

const MAX_ATTEMPTS = 5;

function extractSpreadsheetId(input: string | null | undefined): string {
  const raw = (input ?? '').trim();
  if (!raw) return '';
  const match = raw.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return match?.[1] ?? raw;
}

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

    // Dual authentication: Cron/background worker secret OR authorized Admin JWT
    const workerSecret = Deno.env.get('SHEET_SYNC_WORKER_SECRET') ?? '';
    const incomingWorkerSecret = req.headers.get('x-sync-worker-secret') ?? '';
    const authHeader = req.headers.get('Authorization') ?? '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    const isWorkerCall =
      (workerSecret.length >= 16 && incomingWorkerSecret === workerSecret) ||
      bearer === serviceRoleKey;

    let actorId: string | null = null;
    let actorRole: string = 'system_worker';

    if (!isWorkerCall) {
      if (!bearer) {
        return jsonResponse({ errorCode: 'UNAUTHORIZED' }, 401);
      }
      const { data: userRes, error: userErr } = await adminClient.auth.getUser(bearer);
      if (userErr || !userRes?.user) {
        return jsonResponse({ errorCode: 'UNAUTHORIZED' }, 401);
      }
      actorId = userRes.user.id;
      const [{ data: roleRow }, { data: profRow }] = await Promise.all([
        adminClient.from('user_roles').select('role').eq('user_id', actorId).maybeSingle(),
        adminClient.from('profiles').select('is_active').eq('id', actorId).maybeSingle(),
      ]);
      if (
        !roleRow ||
        !['super_admin', 'event_admin'].includes(roleRow.role) ||
        !profRow?.is_active
      ) {
        return jsonResponse({ errorCode: 'FORBIDDEN' }, 403);
      }
      actorRole = roleRow.role;
    }

    const body = await req.json().catch(() => ({}));
    const action = (body?.action ?? 'process_queue') as SyncAction;
    const eventId = typeof body?.eventId === 'string' ? body.eventId.trim() : '';

    const saEmail = (Deno.env.get('GOOGLE_SERVICE_ACCOUNT_EMAIL') ?? '').trim();
    const saPrivateKey = (Deno.env.get('GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY') ?? '').trim();

    if (action === 'test_connection') {
      const targetSheetInput =
        typeof body?.spreadsheetId === 'string' ? body.spreadsheetId : undefined;
      const isTestConnection = body?.recordEnvironment === 'test';
      const { data: settingsRow } = eventId
        ? await adminClient
            .from('event_settings')
            .select('gsheet_spreadsheet_id, gsheet_worksheet_name, gsheet_summary_worksheet, gsheet_test_spreadsheet_id, gsheet_test_worksheet_name, gsheet_test_summary_worksheet')
            .eq('event_id', eventId)
            .maybeSingle()
        : { data: null };

      const sheetId = extractSpreadsheetId(
        targetSheetInput ??
          (isTestConnection
            ? settingsRow?.gsheet_test_spreadsheet_id || settingsRow?.gsheet_spreadsheet_id
            : settingsRow?.gsheet_spreadsheet_id)
      );
      if (!sheetId) {
        return jsonResponse({ errorCode: 'SPREADSHEET_ID_MISSING' }, 400);
      }
      if (!saEmail || !saPrivateKey) {
        return jsonResponse({ errorCode: 'SHEETS_CREDENTIALS_NOT_CONFIGURED' }, 503);
      }

      const regTab =
        (typeof body?.worksheetName === 'string' && body.worksheetName.trim()) ||
        (isTestConnection
          ? settingsRow?.gsheet_test_worksheet_name || 'TEST_Registrations'
          : settingsRow?.gsheet_worksheet_name || 'Registrations');
      const sumTab =
        (typeof body?.summaryWorksheet === 'string' && body.summaryWorksheet.trim()) ||
        (isTestConnection
          ? settingsRow?.gsheet_test_summary_worksheet || 'TEST_Event Summary'
          : settingsRow?.gsheet_summary_worksheet || 'Event Summary');

      try {
        const token = await mintGoogleAccessToken(saEmail, saPrivateKey);
        const meta = await ensureWorksheetsExist(token, sheetId, [regTab, sumTab]);
        return jsonResponse({
          ok: true,
          spreadsheetTitle: meta.title,
          spreadsheetId: sheetId,
          worksheetName: regTab,
          summaryWorksheet: sumTab,
        });
      } catch (err) {
        const code = sanitizeSyncErrorMessage(err);
        return jsonResponse({ errorCode: code }, 502);
      }
    }

    if (action === 'retry_failed' && eventId) {
      let retryQuery = adminClient
        .from('sheet_sync_jobs')
        .update({ sync_status: 'pending', next_retry_at: new Date().toISOString(), last_error: null })
        .eq('event_id', eventId)
        .eq('sync_status', 'failed');
      if (body?.recordEnvironment === 'test' || body?.recordEnvironment === 'live') {
        retryQuery = retryQuery.eq('record_environment', body.recordEnvironment);
      }
      await retryQuery;
    }

    if (action === 'reconcile' && eventId) {
      const targetEnv = body?.recordEnvironment === 'test' ? 'test' : 'live';
      const { data: allParticipants } = await adminClient
        .from('participants')
        .select('id, registration_code')
        .eq('event_id', eventId)
        .eq('record_environment', targetEnv);

      if (Array.isArray(allParticipants) && allParticipants.length > 0) {
        const { data: existingPending } = await adminClient
          .from('sheet_sync_jobs')
          .select('participant_id')
          .eq('event_id', eventId)
          .eq('record_environment', targetEnv)
          .in('sync_status', ['pending', 'processing']);

        const alreadyPending = new Set(
          (existingPending ?? []).map((r) => r.participant_id).filter(Boolean)
        );

        const inserts = allParticipants
          .filter((p) => !alreadyPending.has(p.id))
          .map((p) => ({
            event_id: eventId,
            participant_id: p.id,
            registration_code: p.registration_code,
            record_environment: targetEnv,
            target_worksheet: targetEnv === 'test' ? 'TEST_Registrations' : 'Registrations',
            operation_type: 'upsert_registration',
            sync_status: 'pending',
            next_retry_at: new Date().toISOString(),
          }));

        if (inserts.length > 0) {
          await adminClient.from('sheet_sync_jobs').insert(inserts);
        }
      }
    }

    if (!saEmail || !saPrivateKey) {
      return jsonResponse({
        processed: 0,
        synced: 0,
        failed: 0,
        errorCode: 'SHEETS_CREDENTIALS_NOT_CONFIGURED',
      });
    }

    // Atomically claim due pending jobs using FOR UPDATE SKIP LOCKED so concurrent invocations never double-write
    const nowIso = new Date().toISOString();
    const { data: dueJobs, error: jobsErr } = await adminClient.rpc('claim_sheet_sync_jobs', {
      p_event_id: eventId || null,
      p_limit: 25,
    });

    if (jobsErr || !Array.isArray(dueJobs) || dueJobs.length === 0) {
      return jsonResponse({ ok: true, processed: 0, synced: 0, failed: 0 });
    }

    const accessToken = await mintGoogleAccessToken(saEmail, saPrivateKey);

    // Group strictly by (event_id, record_environment) so TEST jobs NEVER touch Registrations tab
    const byBucket = new Map<string, { evId: string; env: 'live' | 'test'; jobs: typeof dueJobs }>();
    for (const job of dueJobs) {
      const env: 'live' | 'test' = job.record_environment === 'test' ? 'test' : 'live';
      const bucketKey = `${job.event_id}:${env}`;
      const bucket = byBucket.get(bucketKey) ?? { evId: job.event_id, env, jobs: [] };
      bucket.jobs.push(job);
      byBucket.set(bucketKey, bucket);
    }

    let syncedCount = 0;
    let failedCount = 0;

    for (const { evId, env, jobs: evJobs } of byBucket.values()) {
      const [{ data: evRow }, { data: settingsRow }, { data: fieldRows }] = await Promise.all([
        adminClient
          .from('events')
          .select('id, title_en, edition_year, registration_status, registration_mode')
          .eq('id', evId)
          .maybeSingle(),
        adminClient
          .from('event_settings')
          .select(
            'gsheet_enabled, gsheet_spreadsheet_id, gsheet_worksheet_name, gsheet_summary_worksheet, gsheet_test_spreadsheet_id, gsheet_test_worksheet_name, gsheet_test_summary_worksheet'
          )
          .eq('event_id', evId)
          .maybeSingle(),
        adminClient
          .from('registration_fields')
          .select('field_key, label_en')
          .eq('event_id', evId)
          .eq('is_enabled', true)
          .order('display_order', { ascending: true }),
      ]);

      const liveSheetId = extractSpreadsheetId(settingsRow?.gsheet_spreadsheet_id);
      const sheetId =
        env === 'test'
          ? extractSpreadsheetId(settingsRow?.gsheet_test_spreadsheet_id || settingsRow?.gsheet_spreadsheet_id)
          : liveSheetId;

      if (!settingsRow?.gsheet_enabled || !sheetId) {
        const jobIds = evJobs.map((j) => j.id);
        await adminClient
          .from('sheet_sync_jobs')
          .update({ sync_status: 'skipped', last_error: 'SPREADSHEET_DISABLED', completed_at: nowIso })
          .in('id', jobIds);
        continue;
      }

      const liveTab = settingsRow.gsheet_worksheet_name || 'Registrations';
      const regTab =
        env === 'test'
          ? settingsRow.gsheet_test_worksheet_name?.trim() || 'TEST_Registrations'
          : liveTab;
      const sumTab =
        env === 'test'
          ? settingsRow.gsheet_test_summary_worksheet?.trim() || 'TEST_Event Summary'
          : settingsRow.gsheet_summary_worksheet || 'Event Summary';

      try {
        // Hard isolation barrier: test jobs must NEVER write into the official Registrations tab
        if (env === 'test' && regTab.toLowerCase() === liveTab.toLowerCase() && sheetId === liveSheetId) {
          throw new Error('SANDBOX_ISOLATION_VIOLATION');
        }

        await ensureWorksheetsExist(accessToken, sheetId, [regTab, sumTab]);
        const rowMap = await getColumnARowIndexMap(accessToken, sheetId, regTab);

        const extraFields = (fieldRows ?? []).filter(
          (f) => !['full_name', 'gender', 'age', 'mobile_number', 'address'].includes(f.field_key)
        );

        const headers = [
          'Registration ID',
          'Registration Date and Time (IST)',
          'Full Name',
          'Gender',
          'Age',
          'Mobile Number',
          'Address',
          'Registration Status',
          'Attendance Status',
          'Check-in Time (IST)',
          'Badge Distribution',
          'Coupon Distribution',
          'Minor / Guardian Info',
          ...extraFields.map((f) => f.label_en || f.field_key),
        ];

        await ensureHeaderRow(accessToken, sheetId, regTab, headers, rowMap);

        for (const job of evJobs) {
          try {
            if (job.operation_type === 'anonymize_delete' || !job.participant_id) {
              if (rowMap.has(job.registration_code)) {
                const emptyCols = new Array(Math.max(0, headers.length - 8)).fill('');
                await upsertSheetRowByCode(
                  accessToken,
                  sheetId,
                  regTab,
                  job.registration_code,
                  [
                    sanitizeSheetCell(job.registration_code),
                    '',
                    'ANONYMIZED / REMOVED',
                    '',
                    '',
                    '',
                    '',
                    'removed',
                    ...emptyCols,
                  ],
                  rowMap
                );
              }
            } else {
              const [{ data: p }, { data: att }, { data: dists }, { data: resps }] =
                await Promise.all([
                  adminClient
                    .from('participants')
                    .select('id, registration_code, created_at, full_name, gender, age, mobile_number, address, locality, status, is_minor, guardian_name, guardian_mobile')
                    .eq('id', job.participant_id)
                    .maybeSingle(),
                  adminClient
                    .from('attendance')
                    .select('checked_in_at')
                    .eq('participant_id', job.participant_id)
                    .maybeSingle(),
                  adminClient
                    .from('distributions')
                    .select('item_type, distributed_at')
                    .eq('participant_id', job.participant_id),
                  adminClient
                    .from('participant_responses')
                    .select('field_key, response_value')
                    .eq('participant_id', job.participant_id),
                ]);

              if (p) {
                const badgeRow = dists?.find((d) => d.item_type === 'badge');
                const couponRow = dists?.find((d) => d.item_type === 'coupon');
                const respMap = new Map(
                  (resps ?? []).map((r) => [r.field_key, r.response_value])
                );

                const guardianNote = p.is_minor
                  ? `Minor (${sanitizeSheetCell(p.guardian_name || 'Guardian')} / ${formatPhoneAsSheetText(p.guardian_mobile)})`
                  : 'No';

                const rowValues: string[] = [
                  sanitizeSheetCell(p.registration_code),
                  formatTimestampIst(p.created_at),
                  sanitizeSheetCell(p.full_name),
                  sanitizeSheetCell(p.gender ?? respMap.get('gender') ?? ''),
                  sanitizeSheetCell(p.age ?? respMap.get('age') ?? ''),
                  formatPhoneAsSheetText(p.mobile_number),
                  sanitizeSheetCell(p.address ?? respMap.get('address') ?? p.locality ?? ''),
                  sanitizeSheetCell(p.status),
                  att?.checked_in_at ? 'Checked In' : 'Not Checked In',
                  formatTimestampIst(att?.checked_in_at),
                  badgeRow?.distributed_at
                    ? `Distributed (${formatTimestampIst(badgeRow.distributed_at)})`
                    : 'Pending',
                  couponRow?.distributed_at
                    ? `Distributed (${formatTimestampIst(couponRow.distributed_at)})`
                    : 'Pending',
                  guardianNote,
                  ...extraFields.map((f) => sanitizeSheetCell(respMap.get(f.field_key) ?? '')),
                ];

                await upsertSheetRowByCode(
                  accessToken,
                  sheetId,
                  regTab,
                  p.registration_code,
                  rowValues,
                  rowMap
                );
              }
            }

            await adminClient
              .from('sheet_sync_jobs')
              .update({
                sync_status: 'synced',
                attempt_count: job.attempt_count + 1,
                last_error: null,
                completed_at: new Date().toISOString(),
              })
              .eq('id', job.id);
            syncedCount += 1;
          } catch (jobErr) {
            const nextAttempt = job.attempt_count + 1;
            const exhausted = nextAttempt >= MAX_ATTEMPTS;
            const backoffSec = computeBackoffSeconds(nextAttempt);
            const nextRetry = new Date(Date.now() + backoffSec * 1000).toISOString();

            await adminClient
              .from('sheet_sync_jobs')
              .update({
                sync_status: exhausted ? 'failed' : 'pending',
                attempt_count: nextAttempt,
                last_error: sanitizeSyncErrorMessage(jobErr),
                next_retry_at: nextRetry,
              })
              .eq('id', job.id);
            failedCount += 1;
          }
        }

        // Refresh Event Summary / TEST_Event Summary worksheet strictly scoped by record_environment
        const [
          { count: totalCount },
          { count: confirmedCount },
          { count: pendingCount },
          { count: cancelledCount },
          { count: checkinCount },
          { count: badgeCount },
          { count: couponCount },
        ] = await Promise.all([
          adminClient
            .from('participants')
            .select('id', { count: 'exact', head: true })
            .eq('event_id', evId)
            .eq('record_environment', env)
            .neq('status', 'cancelled'),
          adminClient
            .from('participants')
            .select('id', { count: 'exact', head: true })
            .eq('event_id', evId)
            .eq('record_environment', env)
            .eq('status', 'confirmed'),
          adminClient
            .from('participants')
            .select('id', { count: 'exact', head: true })
            .eq('event_id', evId)
            .eq('record_environment', env)
            .eq('status', 'pending'),
          adminClient
            .from('participants')
            .select('id', { count: 'exact', head: true })
            .eq('event_id', evId)
            .eq('record_environment', env)
            .eq('status', 'cancelled'),
          adminClient
            .from('attendance')
            .select('id', { count: 'exact', head: true })
            .eq('event_id', evId)
            .eq('record_environment', env),
          adminClient
            .from('distributions')
            .select('id', { count: 'exact', head: true })
            .eq('event_id', evId)
            .eq('record_environment', env)
            .eq('item_type', 'badge'),
          adminClient
            .from('distributions')
            .select('id', { count: 'exact', head: true })
            .eq('event_id', evId)
            .eq('record_environment', env)
            .eq('item_type', 'coupon'),
        ]);

        const syncTimestamp = new Date().toISOString();
        await writeSummarySheet(accessToken, sheetId, sumTab, [
          ['Metric', 'Value'],
          ['Environment', env.toUpperCase()],
          ['Event Title', String(evRow?.title_en ?? 'Shri Siddhivinayak Navsachi Padayatra')],
          ['Edition Year', String(evRow?.edition_year ?? 2027)],
          ['Registration Mode', String(evRow?.registration_mode ?? 'CLOSED')],
          ['Active Registrations', String(totalCount ?? 0)],
          ['Confirmed Registrations', String(confirmedCount ?? 0)],
          ['Pending Registrations', String(pendingCount ?? 0)],
          ['Cancelled Registrations', String(cancelledCount ?? 0)],
          ['Attendance Checked In', String(checkinCount ?? 0)],
          ['Badges Distributed', String(badgeCount ?? 0)],
          ['Coupons Distributed', String(couponCount ?? 0)],
          ['Last Synchronized (IST)', formatTimestampIst(syncTimestamp)],
        ]);

        if (env === 'live') {
          await adminClient
            .from('event_settings')
            .update({ gsheet_last_sync_at: syncTimestamp })
            .eq('event_id', evId);
        }

        await adminClient.from('audit_logs').insert({
          event_id: evId,
          actor_id: actorId,
          actor_role: actorRole,
          action: env === 'test' ? 'google_sheets_test_sync_batch' : 'google_sheets_sync_batch',
          entity_type: 'sheet_sync_jobs',
          details: { action, record_environment: env, worksheet: regTab, processed: evJobs.length, synced: syncedCount, failed: failedCount },
        });
      } catch (evErr) {
        const safeErr = sanitizeSyncErrorMessage(evErr);
        for (const job of evJobs) {
          const nextAttempt = job.attempt_count + 1;
          const exhausted = nextAttempt >= MAX_ATTEMPTS;
          const backoffSec = computeBackoffSeconds(nextAttempt);
          await adminClient
            .from('sheet_sync_jobs')
            .update({
              sync_status: exhausted ? 'failed' : 'pending',
              attempt_count: nextAttempt,
              last_error: safeErr,
              next_retry_at: new Date(Date.now() + backoffSec * 1000).toISOString(),
            })
            .eq('id', job.id);
        }
        failedCount += evJobs.length;
      }
    }

    return jsonResponse({
      ok: true,
      processed: dueJobs.length,
      synced: syncedCount,
      failed: failedCount,
    });
  } catch (err) {
    return jsonResponse({ errorCode: sanitizeSyncErrorMessage(err) }, 500);
  }
});
