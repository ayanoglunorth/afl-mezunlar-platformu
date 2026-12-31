-- YKS 2026 students who signed up before the client sent graduation_year were left unverified.
-- Verify those whose school number and name match an unclaimed alumni registry entry.
WITH matched AS (
  SELECT p.id AS profile_id, r.id AS registry_id
  FROM public.profiles p
  JOIN auth.users u ON u.id = p.id
  JOIN public.alumni_registry r
    ON r.id::text = u.raw_user_meta_data->>'registry_entry_id'
  WHERE p.role = 'student'
    AND p.is_verified IS NOT TRUE
    AND p.current_grade = 'YKS 2026 Yeni Mezun'
    AND BTRIM(r.student_number) = BTRIM(p.student_number)
    AND r.full_name_normalized = UPPER(BTRIM(p.full_name))
    AND r.is_claimed IS NOT TRUE
), claimed AS (
  UPDATE public.alumni_registry r
  SET is_claimed = TRUE, claimed_by = m.profile_id
  FROM matched m
  WHERE r.id = m.registry_id
  RETURNING m.profile_id
)
UPDATE public.profiles SET is_verified = TRUE
WHERE id IN (SELECT profile_id FROM claimed);
