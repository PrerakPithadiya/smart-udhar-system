-- Create profile in public.users when a new auth user is created (e.g. signup).
-- This runs server-side so the profile exists even if the client session is not yet
-- set (e.g. when "Confirm email" is enabled), avoiding RLS blocking the client insert.

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  display_name text;
  biz_name text;
  mobile_num text;
  avatar_url text;
BEGIN
  display_name := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'name'), ''), 'User');
  biz_name := NULLIF(TRIM(NEW.raw_user_meta_data->>'business_name'), '');
  mobile_num := NULLIF(TRIM(NEW.raw_user_meta_data->>'mobile'), '');
  avatar_url := 'https://api.dicebear.com/7.x/initials/svg?seed=' || display_name;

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
    NEW.id,
    display_name,
    NEW.email,
    avatar_url,
    'admin',
    biz_name,
    NEW.id,
    mobile_num,
    COALESCE(NEW.created_at, NOW()),
    NULL,
    'self',
    true
  )
  ON CONFLICT (id) DO UPDATE SET
    name = COALESCE(EXCLUDED.name, users.name),
    email = EXCLUDED.email,
    avatar = COALESCE(EXCLUDED.avatar, users.avatar),
    business_name = COALESCE(EXCLUDED.business_name, users.business_name),
    mobile = COALESCE(EXCLUDED.mobile, users.mobile),
    updated_at = NOW();

  RETURN NEW;
END;
$$;

-- Drop if exists to make migration idempotent
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();
