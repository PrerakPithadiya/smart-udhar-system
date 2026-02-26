# Project setup checklist

Use this list to finish setup. Provide the items below only if you want the related feature.

---

## Already configured (no action needed)

- **Supabase** – URL and anon key in `.env.local`
- **Supabase MCP** – `.cursor/mcp.json` (secret + publishable keys + project ref)
- **App** – Auth, signup, RPC profile creation, migrations 001–011 in repo

---

## Optional: provide only if you want this

### 1. **Gemini API key** (Dashboard AI Assistant)

- **What:** Google AI API key for the “AI Business Assistant” on the dashboard.
- **Where:** [Google AI Studio](https://aistudio.google.com/apikey) → Create API key.
- **Add to:** `.env.local` as:
  ```env
  GEMINI_API_KEY=your-key-here
  ```
- **If you skip:** The AI widget will show “API Key not configured.”

---

### 2. **Database password** (only for CLI / direct DB)

- **What:** Supabase project database password (from Project Settings → Database).
- **When needed:** If you run migrations or scripts via `supabase db push` or a direct Postgres client.
- **Add to:** `.env.local` as (replace `[PASSWORD]`):
  ```env
  DATABASE_URL=postgresql://postgres:[PASSWORD]@db.jcnyeuguozfpeamrytna.supabase.co:5432/postgres
  ```
- **If you skip:** App still works; only CLI/direct DB usage is affected.

---

### 3. **Supabase migrations** (one-time)

- **What:** Run migrations so tables and RPC exist (signup, profile, etc.).
- **How:** In [Supabase Dashboard](https://supabase.com/dashboard) → SQL Editor, run in order:
  - `supabase/migrations/001_setup_schema.sql` through `011_upsert_user_profile_rpc.sql`
- **Or:** If you use Supabase CLI: `supabase db push`
- **If you skip:** Signup and app features that use the DB will fail until migrations are run.

---

### 4. **Keep MCP config out of Git** (recommended)

- **What:** Avoid committing Supabase keys in `.cursor/mcp.json`.
- **How:** Add to `.gitignore`:
  ```gitignore
  .cursor/mcp.json
  ```
- **If you skip:** Keys may be committed; use only if the repo is private and you accept that risk.

---

## Summary

| Item                 | Required? | You provide              |
|----------------------|-----------|---------------------------|
| Supabase URL + key   | Yes       | Already in `.env.local`  |
| MCP keys + project   | Yes       | Already in `.cursor/mcp.json` |
| Gemini API key       | No        | Only if you want AI widget |
| DB password          | No        | Only for CLI/direct DB   |
| Run migrations       | Yes (once)| Run SQL or `supabase db push` |
| .gitignore for MCP    | Recommended | Add line above          |

If you send the **Gemini API key** (and optionally the **database password**), I can show exactly where to put them and update any remaining placeholders.
