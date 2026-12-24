-- Align Founder English designation cleanly with official requirement ("Founder & President")
UPDATE public.event_settings es
SET founder_role_en = 'Founder & President'
FROM public.events e
WHERE es.event_id = e.id
  AND e.slug = 'padayatra-2027'
  AND es.founder_role_en IS DISTINCT FROM 'Founder & President';
