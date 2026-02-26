-- Track password changes on users table

ALTER TABLE users ADD COLUMN IF NOT EXISTS password_updated_at TIMESTAMP WITH TIME ZONE;

UPDATE users
SET password_updated_at = COALESCE(password_updated_at, updated_at)
WHERE password_updated_at IS NULL;

CREATE OR REPLACE FUNCTION set_password_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.password_hash IS DISTINCT FROM OLD.password_hash THEN
    NEW.password_updated_at = NOW();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_password_updated_at ON users;
CREATE TRIGGER trg_users_password_updated_at
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION set_password_updated_at();
