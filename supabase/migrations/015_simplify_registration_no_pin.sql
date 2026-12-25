-- ============================================================================
-- 015_simplify_registration_no_pin.sql
-- Safely removes participant recovery PIN requirement while preserving all
-- existing participant/pass records, migrations, and security constraints.
-- ============================================================================

ALTER TABLE public.participants
  ALTER COLUMN recovery_pin_hash DROP NOT NULL,
  ALTER COLUMN recovery_pin_salt DROP NOT NULL;

COMMENT ON COLUMN public.participants.recovery_pin_hash IS
  'Legacy nullable column retained for historical compatibility; new registrations do not collect or store a recovery PIN.';
