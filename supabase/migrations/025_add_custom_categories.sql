-- Migration: Add custom_categories JSONB column to users table
-- This stores user-defined item categories that persist across sessions

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS custom_categories JSONB NOT NULL DEFAULT '[]'::jsonb;

-- Index for faster lookup (optional but good practice)
CREATE INDEX IF NOT EXISTS idx_users_custom_categories
  ON users USING GIN (custom_categories);
