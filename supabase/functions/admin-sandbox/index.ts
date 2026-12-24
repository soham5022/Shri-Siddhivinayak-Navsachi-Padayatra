import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import {
  clearSheetRowsExceptHeader,
  ensureWorksheetsExist,
  mintGoogleAccessToken,
  sanitizeSyncErrorMessage,
} from '../_shared/googleSheets.ts';

type SandboxAction = 'set_mode' | 'clear_test_data';
type RegistrationMode = 'CLOSED' | 'TEST' | 'LIVE';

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

    const authHeader = req.headers.get('Authorization') ?? '';
    const jwt = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!jwt) {
      return jsonResponse({ errorCode: 'UNAUTHORIZED' }, 401);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: userRes, error: userErr } = await adminClient.auth.getUser(jwt);
    if (userErr || !userRes?.user) {
      return jsonResponse({ errorCode: 'UNAUTHORIZED' }, 401);
    }

    const actorId = userRes.user.id;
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

    const body = await req.json().catch(() => ({}));
    const action = body?.action as SandboxAction;
    const eventId = typeof body?.eventId === 'string' ? body.eventId.trim() : '';

    if (!eventId) {
      return jsonResponse({ errorCode: 'EVENT_REQUIRED' }, 400);
    }

    const { data: evRow, error: evErr } = await adminClient
      .from('events')
      .select('id, registration_mode, registration_status, is_published, is_archived')
      .eq('id', eventId)
      .maybeSingle();

    if (evErr || !evRow) {
      return jsonResponse({ errorCode: 'EVENT_NOT_FOUND' }, 404);
    }

    if (action === 'set_mode') {
      const nextMode = String(body?.mode ?? '').toUpperCase() as RegistrationMode;
      if (!['CLOSED', 'TEST', 'LIVE'].includes(nextMode)) {
        return jsonResponse({ errorCode: 'INVALID_MODE' }, 400);
      }

      if (body?.confirmed !== true) {
        return jsonResponse({ errorCode: 'CONFIRMATION_REQUIRED' }, 400);
      }

      let nextStatus = evRow.registration_status;
      if (nextMode === 'LIVE') {
        nextStatus = 'open';
      } else if (nextMode === 'CLOSED') {
        nextStatus = body?.closedStatus === 'coming_soon' ? 'coming_soon' : 'closed';
      } else if (nextMode === 'TEST') {
        nextStatus = evRow.registration_status === 'open' ? 'closed' : evRow.registration_status;
      }

      const { data: updatedEv, error: updErr } = await adminClient
        .from('events')
        .update({
          registration_mode: nextMode,
          registration_status: nextStatus,
        })
        .eq('id', eventId)
        .select('id, registration_mode, registration_status')
        .single();

      if (updErr) {
        const msg = updErr.message ?? '';
        if (msg.includes('READINESS_INCOMPLETE')) {
          return jsonResponse({ errorCode: 'READINESS_INCOMPLETE', message: msg }, 409);
        }
        return jsonResponse({ errorCode: 'MODE_UPDATE_FAILED' }, 500);
      }

      await adminClient.from('audit_logs').insert({
        event_id: eventId,
        actor_id: actorId,
        actor_role: roleRow.role,
        action: 'registration_mode_changed',
        entity_type: 'events',
        entity_id: eventId,
        details: {
          previous_mode: evRow.registration_mode,
          previous_status: evRow.registration_status,
          next_mode: updatedEv.registration_mode,
          next_status: updatedEv.registration_status,
        },
      });

      return jsonResponse({ ok: true, event: updatedEv });
    }

    if (action === 'clear_test_data') {
      if (body?.confirmText !== 'CLEAR TEST DATA') {
        return jsonResponse({ errorCode: 'CONFIRMATION_TEXT_MISMATCH' }, 400);
      }

      const { data: cleanupSummary, error: cleanErr } = await adminClient.rpc(
        'clear_sandbox_test_data',
        { p_event_id: eventId }
      );

      if (cleanErr) {
        return jsonResponse({ errorCode: 'CLEAR_TEST_DATA_FAILED' }, 500);
      }

      let sheetCleared = false;
      let sheetError: string | null = null;

      if (body?.clearGoogleTestSheet !== false) {
        const saEmail = (Deno.env.get('GOOGLE_SERVICE_ACCOUNT_EMAIL') ?? '').trim();
        const saKey = (Deno.env.get('GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY') ?? '').trim();

        const { data: settingsRow } = await adminClient
          .from('event_settings')
          .select('gsheet_enabled, gsheet_spreadsheet_id, gsheet_test_spreadsheet_id, gsheet_test_worksheet_name, gsheet_test_summary_worksheet, gsheet_worksheet_name')
          .eq('event_id', eventId)
          .maybeSingle();

        const testSheetId = extractSpreadsheetId(
          settingsRow?.gsheet_test_spreadsheet_id || settingsRow?.gsheet_spreadsheet_id
        );
        const testTab = settingsRow?.gsheet_test_worksheet_name?.trim() || 'TEST_Registrations';
        const testSumTab = settingsRow?.gsheet_test_summary_worksheet?.trim() || 'TEST_Event Summary';
        const liveTab = settingsRow?.gsheet_worksheet_name?.trim() || 'Registrations';

        if (saEmail && saKey && settingsRow?.gsheet_enabled && testSheetId) {
          try {
            if (
              testTab.toLowerCase() === liveTab.toLowerCase() &&
              testSheetId === extractSpreadsheetId(settingsRow?.gsheet_spreadsheet_id)
            ) {
              throw new Error('SANDBOX_ISOLATION_VIOLATION');
            }
            const token = await mintGoogleAccessToken(saEmail, saKey);
            await ensureWorksheetsExist(token, testSheetId, [testTab, testSumTab]);
            await clearSheetRowsExceptHeader(token, testSheetId, testTab);
            await clearSheetRowsExceptHeader(token, testSheetId, testSumTab);
            sheetCleared = true;
          } catch (err) {
            sheetError = sanitizeSyncErrorMessage(err);
          }
        }
      }

      await adminClient.from('audit_logs').insert({
        event_id: eventId,
        actor_id: actorId,
        actor_role: roleRow.role,
        action: 'sandbox_test_data_cleared',
        entity_type: 'participants',
        details: {
          ...(typeof cleanupSummary === 'object' && cleanupSummary ? cleanupSummary : {}),
          sheet_cleared: sheetCleared,
        },
      });

      return jsonResponse({
        ok: true,
        summary: cleanupSummary,
        sheetCleared,
        sheetError,
      });
    }

    return jsonResponse({ errorCode: 'INVALID_ACTION' }, 400);
  } catch (err) {
    return jsonResponse({ errorCode: sanitizeSyncErrorMessage(err) }, 500);
  }
});
