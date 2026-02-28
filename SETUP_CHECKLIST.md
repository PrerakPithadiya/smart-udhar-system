# Project setup checklist

Use this list to finish setup. Provide the items below only if you want the related feature.

---

## Already configured (no action needed)

- **Database** – URL and connection string in `.env.local`
- **MCP** – `.cursor/mcp.json` (secret + publishable keys + project ref)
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

- **What:** MySQL database connection string.
- **When needed:** When you run the application to connect to your MySQL database.
- **Add to:** `.env.local` as:
  ```env
  DATABASE_URL=mysql://username:password@host:port/database_name
  ```
- **If you skip:** App will not connect to the database properly.

---

### 3. **Prisma migrations** (one-time)

- **What:** Run migrations to create database tables and schemas.
- **How:** Run the following command in your project directory:
  ```bash
  npx prisma migrate dev
  ```
- **If you skip:** Signup and app features that use the DB will fail until migrations are run.

---

### 4. **Keep MCP config out of Git** (recommended)

- **What:** Avoid committing sensitive keys in `.cursor/mcp.json`.
- **How:** Add to `.gitignore`:
  ```gitignore
  .cursor/mcp.json
  ```
- **If you skip:** Keys may be committed; use only if the repo is private and you accept that risk.

---

## Summary

| Item                 | Required? | You provide              |
|----------------------|-----------|---------------------------|
| Database URL + config| Yes       | Already in `.env.local`  |
| MCP keys + project   | Yes       | Already in `.cursor/mcp.json` |
| Gemini API key       | No        | Only if you want AI widget |
| DB password          | No        | Only for CLI/direct DB   |
| Run migrations       | Yes (once)| Run `npx prisma migrate dev` |
| .gitignore for MCP    | Recommended | Add line above          |

If you send the **Gemini API key** (and optionally the **database password**), I can show exactly where to put them and update any remaining placeholders.
