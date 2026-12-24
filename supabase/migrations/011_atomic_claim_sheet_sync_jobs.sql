-- ============================================================================
-- 011_atomic_claim_sheet_sync_jobs.sql
-- Prevents concurrent sync workers (triggered by simultaneous registrations)
-- from picking up the same pending sheet_sync_jobs row twice.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.claim_sheet_sync_jobs(
  p_event_id uuid DEFAULT NULL,
  p_limit integer DEFAULT 25
)
RETURNS SETOF public.sheet_sync_jobs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_safe_limit integer := GREATEST(1, LEAST(COALESCE(p_limit, 25), 100));
BEGIN
  -- Recover stale 'processing' locks older than 5 minutes after unexpected worker crash
  UPDATE public.sheet_sync_jobs
  SET sync_status = 'pending',
      next_retry_at = now()
  WHERE sync_status = 'processing'
    AND next_retry_at < now() - interval '5 minutes';

  RETURN QUERY
  WITH claimed AS (
    SELECT j.id
    FROM public.sheet_sync_jobs j
    WHERE j.sync_status = 'pending'
      AND j.next_retry_at <= now()
      AND (p_event_id IS NULL OR j.event_id = p_event_id)
    ORDER BY j.created_at ASC
    FOR UPDATE SKIP LOCKED
    LIMIT v_safe_limit
  )
  UPDATE public.sheet_sync_jobs target
  SET sync_status = 'processing',
      next_retry_at = now() + interval '5 minutes'
  FROM claimed
  WHERE target.id = claimed.id
  RETURNING target.*;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_sheet_sync_jobs(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_sheet_sync_jobs(uuid, integer) TO service_role;
