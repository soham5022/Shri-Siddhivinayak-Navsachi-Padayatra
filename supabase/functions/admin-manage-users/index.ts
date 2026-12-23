import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

type StaffRole = 'super_admin' | 'event_admin' | 'volunteer';

function normalizeRole(raw: unknown): StaffRole {
  if (raw === 'super_admin') return 'super_admin';
  if (raw === 'event_admin' || raw === 'admin') return 'event_admin';
  return 'volunteer';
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

    const { data: userResult, error: userError } = await adminClient.auth.getUser(jwt);
    if (userError || !userResult?.user) {
      return jsonResponse({ errorCode: 'UNAUTHORIZED' }, 401);
    }

    const callerId = userResult.user.id;
    const [{ data: callerRoleRow }, { data: callerProfile }] = await Promise.all([
      adminClient.from('user_roles').select('role').eq('user_id', callerId).maybeSingle(),
      adminClient.from('profiles').select('is_active').eq('id', callerId).maybeSingle(),
    ]);

    const callerRole = callerRoleRow?.role as StaffRole | undefined;
    if (
      !callerRole ||
      !['super_admin', 'event_admin'].includes(callerRole) ||
      !callerProfile?.is_active
    ) {
      return jsonResponse({ errorCode: 'FORBIDDEN' }, 403);
    }

    const isSuperAdmin = callerRole === 'super_admin';
    const body = await req.json();
    const action = body?.action;

    if (action === 'create_staff') {
      const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body?.password === 'string' ? body.password : '';
      const fullName = typeof body?.fullName === 'string' ? body.fullName.trim() : '';
      const phone = typeof body?.phone === 'string' && body.phone.trim() ? body.phone.trim() : null;
      const checkpoint =
        typeof body?.assignedCheckpoint === 'string' && body.assignedCheckpoint.trim()
          ? body.assignedCheckpoint.trim()
          : null;
      const targetRole = normalizeRole(body?.role);

      // Event Admins may only create Volunteers; only Super Admins can create Admin roles
      if (!isSuperAdmin && targetRole !== 'volunteer') {
        return jsonResponse({ errorCode: 'SUPER_ADMIN_REQUIRED' }, 403);
      }

      if (!email || password.length < 8 || fullName.length < 2) {
        return jsonResponse({ errorCode: 'INVALID_STAFF_INPUT' }, 400);
      }

      const { data: createdAuth, error: createError } = await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName },
      });

      if (createError || !createdAuth?.user) {
        return jsonResponse(
          { errorCode: 'CREATE_USER_FAILED', message: createError?.message ?? 'Failed' },
          400
        );
      }

      const newUserId = createdAuth.user.id;

      await adminClient.from('profiles').insert({
        id: newUserId,
        full_name: fullName,
        email,
        phone,
        assigned_checkpoint: checkpoint,
        is_active: true,
      });

      await adminClient.from('user_roles').insert({
        user_id: newUserId,
        role: targetRole,
        created_by: callerId,
      });

      await adminClient.from('audit_logs').insert({
        actor_id: callerId,
        actor_role: callerRole,
        action: 'staff_created',
        entity_type: 'user_roles',
        entity_id: newUserId,
        details: { email, role: targetRole, full_name: fullName },
      });

      return jsonResponse({ ok: true, userId: newUserId }, 201);
    }

    if (action === 'toggle_active') {
      const targetUserId = typeof body?.userId === 'string' ? body.userId : '';
      const isActive = Boolean(body?.isActive);
      if (!targetUserId || targetUserId === callerId) {
        return jsonResponse({ errorCode: 'INVALID_TARGET' }, 400);
      }

      const { data: targetRoleRow } = await adminClient
        .from('user_roles')
        .select('role')
        .eq('user_id', targetUserId)
        .maybeSingle();

      if (!isSuperAdmin && targetRoleRow?.role !== 'volunteer') {
        return jsonResponse({ errorCode: 'SUPER_ADMIN_REQUIRED' }, 403);
      }

      await adminClient.from('profiles').update({ is_active: isActive }).eq('id', targetUserId);

      await adminClient.from('audit_logs').insert({
        actor_id: callerId,
        actor_role: callerRole,
        action: 'staff_status_updated',
        entity_type: 'profiles',
        entity_id: targetUserId,
        details: { is_active: isActive },
      });

      return jsonResponse({ ok: true });
    }

    if (action === 'update_staff') {
      const targetUserId = typeof body?.userId === 'string' ? body.userId : '';
      const targetRole = normalizeRole(body?.role);
      const checkpoint =
        typeof body?.assignedCheckpoint === 'string' && body.assignedCheckpoint.trim()
          ? body.assignedCheckpoint.trim()
          : null;

      if (!targetUserId) {
        return jsonResponse({ errorCode: 'INVALID_TARGET' }, 400);
      }

      const { data: existingRoleRow } = await adminClient
        .from('user_roles')
        .select('role')
        .eq('user_id', targetUserId)
        .maybeSingle();

      if (!isSuperAdmin && (existingRoleRow?.role !== 'volunteer' || targetRole !== 'volunteer')) {
        return jsonResponse({ errorCode: 'SUPER_ADMIN_REQUIRED' }, 403);
      }

      if (targetUserId === callerId && targetRole !== 'super_admin') {
        return jsonResponse({ errorCode: 'CANNOT_DEMOTE_SELF' }, 400);
      }

      await adminClient
        .from('profiles')
        .update({ assigned_checkpoint: checkpoint })
        .eq('id', targetUserId);

      await adminClient.from('user_roles').update({ role: targetRole }).eq('user_id', targetUserId);

      await adminClient.from('audit_logs').insert({
        actor_id: callerId,
        actor_role: callerRole,
        action: 'staff_updated',
        entity_type: 'user_roles',
        entity_id: targetUserId,
        details: { role: targetRole, assigned_checkpoint: checkpoint },
      });

      return jsonResponse({ ok: true });
    }

    if (action === 'reset_password') {
      const targetUserId = typeof body?.userId === 'string' ? body.userId : '';
      const newPassword = typeof body?.password === 'string' ? body.password : '';
      if (!targetUserId || newPassword.length < 8) {
        return jsonResponse({ errorCode: 'INVALID_PASSWORD' }, 400);
      }

      const { data: targetRoleRow } = await adminClient
        .from('user_roles')
        .select('role')
        .eq('user_id', targetUserId)
        .maybeSingle();

      if (!isSuperAdmin && targetRoleRow?.role !== 'volunteer') {
        return jsonResponse({ errorCode: 'SUPER_ADMIN_REQUIRED' }, 403);
      }

      const { error: pwErr } = await adminClient.auth.admin.updateUserById(targetUserId, {
        password: newPassword,
      });

      if (pwErr) {
        return jsonResponse({ errorCode: 'RESET_FAILED', message: pwErr.message }, 400);
      }

      await adminClient.from('audit_logs').insert({
        actor_id: callerId,
        actor_role: callerRole,
        action: 'staff_password_reset',
        entity_type: 'profiles',
        entity_id: targetUserId,
      });

      return jsonResponse({ ok: true });
    }

    return jsonResponse({ errorCode: 'UNKNOWN_ACTION' }, 400);
  } catch {
    return jsonResponse({ errorCode: 'INTERNAL_ERROR' }, 500);
  }
});
