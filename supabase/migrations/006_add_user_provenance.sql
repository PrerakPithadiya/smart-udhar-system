ALTER TABLE users ADD COLUMN IF NOT EXISTS created_by_user_id UUID;
ALTER TABLE users ADD COLUMN IF NOT EXISTS created_source TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS credentials_provided BOOLEAN NOT NULL DEFAULT false;

UPDATE users
SET created_source = COALESCE(created_source, 'self')
WHERE created_source IS NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_users_created_by_user_id'
  ) THEN
    ALTER TABLE public.users
      ADD CONSTRAINT fk_users_created_by_user_id
      FOREIGN KEY (created_by_user_id) REFERENCES public.users(id) ON DELETE SET NULL;
  END IF;
END
$$;
