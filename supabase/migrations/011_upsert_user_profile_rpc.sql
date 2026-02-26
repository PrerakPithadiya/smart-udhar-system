-- RPC to create/update the current user's profile in public.users.
-- Runs with SECURITY DEFINER so it works even when RLS would block direct client inserts
-- (e.g. right after signUp when session is not yet fully propagated).
-- Only allows writing the row where id = auth.uid().

CREATE OR REPLACE FUNCTION public.upsert_user_profile(p_profile jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid;
BEGIN
  uid := auth.uid();
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  INSERT INTO public.users (
    id,
    name,
    email,
    avatar,
    role,
    business_name,
    organization_id,
    mobile,
    join_date,
    created_by_user_id,
    created_source,
    credentials_provided
  ) VALUES (
    uid,
    COALESCE(NULLIF(TRIM(p_profile->>'name'), ''), 'User'),
    COALESCE(NULLIF(TRIM(p_profile->>'email'), ''), ''),
    p_profile->>'avatar',
    COALESCE(NULLIF(TRIM(p_profile->>'role'), ''), 'admin'),
    NULLIF(TRIM(p_profile->>'business_name'), ''),
    uid,
    NULLIF(TRIM(p_profile->>'mobile'), ''),
    COALESCE((p_profile->>'join_date')::timestamptz, NOW()),
    (p_profile->>'created_by_user_id')::uuid,
    COALESCE(NULLIF(TRIM(p_profile->>'created_source'), ''), 'self'),
    COALESCE((p_profile->>'credentials_provided')::boolean, true)
  )
  ON CONFLICT (id) DO UPDATE SET
    name = COALESCE(NULLIF(TRIM(EXCLUDED.name), ''), users.name),
    email = EXCLUDED.email,
    avatar = COALESCE(EXCLUDED.avatar, users.avatar),
    role = COALESCE(NULLIF(TRIM(EXCLUDED.role), ''), users.role),
    business_name = COALESCE(EXCLUDED.business_name, users.business_name),
    mobile = COALESCE(EXCLUDED.mobile, users.mobile),
    updated_at = NOW();
END;
$$;

-- Allow authenticated users to call this (they can only affect their own row via auth.uid())
GRANT EXECUTE ON FUNCTION public.upsert_user_profile(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_user_profile(jsonb) TO anon;
