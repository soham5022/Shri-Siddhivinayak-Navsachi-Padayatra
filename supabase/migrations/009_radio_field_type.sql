-- Allow 'radio' alongside 'select' for reference Google Form multiple-choice controls
DO $$
DECLARE
  v_conname text;
BEGIN
  SELECT c.conname INTO v_conname
  FROM pg_constraint c
  JOIN pg_class t ON c.conrelid = t.oid
  WHERE t.relname = 'registration_fields'
    AND c.contype = 'c'
    AND pg_get_constraintdef(c.oid) LIKE '%field_type%';

  IF v_conname IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.registration_fields DROP CONSTRAINT %I', v_conname);
  END IF;
END $$;

ALTER TABLE public.registration_fields
  ADD CONSTRAINT registration_fields_field_type_check CHECK (
    field_type IN ('text', 'tel', 'email', 'number', 'select', 'radio', 'textarea', 'checkbox')
  );

UPDATE public.registration_fields
SET field_type = 'radio'
WHERE field_key = 'gender'
  AND event_id = (SELECT id FROM public.events WHERE slug = 'padayatra-2027' LIMIT 1);
