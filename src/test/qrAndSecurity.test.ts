import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { extractQrToken, generateQrDataUrl, isValidQrPayload } from '../lib/qrUtils';

const ROOT = path.resolve(__dirname, '..', '..');

describe('QR Generation, Privacy & Database Security Invariants', () => {
  it('generates QR image data URL from opaque token payload without PII', async () => {
    const token = 'a'.repeat(64);
    const payload = `SSNP1:${token}`;
    const dataUrl = await generateQrDataUrl(payload);

    expect(dataUrl.startsWith('data:image/png;base64,')).toBe(true);
    expect(isValidQrPayload(payload)).toBe(true);
    expect(extractQrToken(payload)).toBe(token);
  });

  it('extracts token from URL form and rejects malformed/PII QR payloads', () => {
    const token = '0123456789abcdef'.repeat(4);
    expect(extractQrToken(`https://example.com/volunteer?t=${token}`)).toBe(token);
    expect(extractQrToken('{"name":"John","mobile":"9876543210"}')).toBeNull();
    expect(extractQrToken('SSNP1:shorttoken')).toBeNull();
  });

  it('enforces RLS on all 19 PostgreSQL tables and protects PII tables', () => {
    const rlsSql = fs.readFileSync(
      path.join(ROOT, 'supabase/migrations/002_rls_and_storage.sql'),
      'utf-8'
    );

    const requiredTables = [
      'events',
      'event_settings',
      'registration_fields',
      'participants',
      'participant_responses',
      'digital_passes',
      'attendance',
      'distributions',
      'announcements',
      'gallery',
      'organizers',
      'event_schedule',
      'route_stops',
      'guidelines',
      'faqs',
      'profiles',
      'user_roles',
      'audit_logs',
      'rate_limits',
    ];

    for (const table of requiredTables) {
      expect(rlsSql).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`);
    }

    // Participants & digital_passes restricted strictly to admins for direct access
    expect(rlsSql).toContain('CREATE POLICY participants_admin_all ON public.participants');
    expect(rlsSql).toContain('CREATE POLICY digital_passes_admin_all ON public.digital_passes');
    expect(rlsSql).not.toContain('ON public.participants\n  FOR SELECT\n  USING (true)');

    const hardeningSql = fs.readFileSync(
      path.join(ROOT, 'supabase/migrations/004_security_and_index_hardening.sql'),
      'utf-8'
    );
    expect(hardeningSql).toContain('CREATE SCHEMA IF NOT EXISTS app_private');
    expect(hardeningSql).toContain('REVOKE ALL ON FUNCTION public.check_rate_limit');
    expect(hardeningSql).toContain('SECURITY INVOKER');
  });

  it('enforces database uniqueness for duplicate check-ins, distributions, and edition isolation', () => {
    const schemaSql = fs.readFileSync(
      path.join(ROOT, 'supabase/migrations/001_initial_schema.sql'),
      'utf-8'
    );

    expect(schemaSql).toContain('uq_participants_event_mobile_active');
    expect(schemaSql).toContain('participant_id uuid NOT NULL UNIQUE');
    expect(schemaSql).toContain('CONSTRAINT uq_distributions_participant_item UNIQUE (participant_id, item_type)');
    expect(schemaSql).toContain('FOREIGN KEY (participant_id, event_id)');
    expect(schemaSql).toContain('chk_no_sensitive_field_key');

    const rolesAndReadinessSql = fs.readFileSync(
      path.join(ROOT, 'supabase/migrations/005_roles_and_readiness.sql'),
      'utf-8'
    );
    expect(rolesAndReadinessSql).toContain("'super_admin'");
    expect(rolesAndReadinessSql).toContain("'event_admin'");
    expect(rolesAndReadinessSql).toContain("'volunteer'");
    expect(rolesAndReadinessSql).toContain('trg_enforce_event_readiness');
    expect(rolesAndReadinessSql).toContain('READINESS_INCOMPLETE');
  });

  it('never exposes Supabase service-role key anywhere in frontend src/', () => {
    const srcFiles: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name !== 'test') walk(full);
        } else if (/\.(ts|tsx)$/.test(entry.name)) {
          srcFiles.push(full);
        }
      }
    };
    walk(path.join(ROOT, 'src'));

    for (const file of srcFiles) {
      const contents = fs.readFileSync(file, 'utf-8');
      expect(contents).not.toContain('SUPABASE_SERVICE_ROLE_KEY');
      expect(contents).not.toContain('service_role');
    }
  });
});
