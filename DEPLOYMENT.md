# 🚀 Deployment Guide — Smart Udhaar System

**Target domain:** `admin.jamkaapcl.com`  
**Domain provider:** Hostinger  
**Recommended hosting:** Vercel (free, fast, zero-config for Vite/React)

---

## Overview

The build pipeline is:

```
npm run build  →  dist/  →  upload to host  →  point domain
```

---

## Step 1 — Set your environment variables

Before building, you need a `.env` file with the Supabase credentials.

Create a file called `.env` in the project root (`E:\smart-udhaar-system\.env`):

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY_HERE
```

> **Where to find these:**  
> Supabase Dashboard → Your Project → Project Settings → API →  
> `Project URL` and `anon public` key

---

## Step 2 — Build for production

```bash
npm run build
```

This creates a `dist/` folder with the compiled static files.

---

## Step 3 — Deploy (Choose ONE of the options below)

---

### ✅ Option A — Vercel (RECOMMENDED — easiest)

1. Install Vercel CLI:

   ```bash
   npm install -g vercel
   ```

2. Login:

   ```bash
   vercel login
   ```

3. Deploy from the project folder:

   ```bash
   vercel --prod
   ```

   - Framework: **Vite**
   - Build command: `npm run build`
   - Output directory: `dist`

4. Add your environment variables in Vercel:
   - Go to [vercel.com](https://vercel.com) → Your Project → Settings → Environment Variables
   - Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`

5. Connect your custom domain:
   - Vercel Dashboard → Your Project → Settings → Domains
   - Add `admin.jamkaapcl.com`
   - Vercel will give you a CNAME record like: `cname.vercel-dns.com`

---

### Option B — Netlify

1. Build the project: `npm run build`
2. Go to [app.netlify.com](https://app.netlify.com)
3. Drag and drop the `dist/` folder
4. Add environment variables: Site Settings → Environment Variables
5. Add custom domain: Site Settings → Domain Management → Add custom domain

---

### Option C — Hostinger hosting directly

1. Build the project: `npm run build`
2. Log into [hpanel.hostinger.com](https://hpanel.hostinger.com)
3. Go to **Files → File Manager**
4. Navigate to `public_html/` (or the folder for `admin.jamkaapcl.com`)
5. Upload all contents of the `dist/` folder
6. **Important:** Create a `.htaccess` file in `public_html/` with:
   ```apache
   <IfModule mod_rewrite.c>
     RewriteEngine On
     RewriteBase /
     RewriteRule ^index\.html$ - [L]
     RewriteCond %{REQUEST_FILENAME} !-f
     RewriteCond %{REQUEST_FILENAME} !-d
     RewriteRule . /index.html [L]
   </IfModule>
   ```
   _(This ensures React Router works correctly for direct URL access)_

---

## Step 4 — Point the Hostinger domain to Vercel (if using Vercel)

1. Go to **hpanel.hostinger.com** → Domains → Manage → DNS
2. Find or create a **CNAME** record:
   - **Type:** CNAME
   - **Host / Name:** `admin` _(just the subdomain part)_
   - **Value / Points to:** `cname.vercel-dns.com` _(Vercel will show you the exact value)_
   - **TTL:** 3600

3. Wait 5–30 minutes for DNS to propagate
4. Vercel will auto-provision an SSL certificate (HTTPS)

---

## Step 5 — Update Supabase allowed URLs

This is **critical** — without this, login will be blocked on the live domain.

1. Go to **Supabase Dashboard** → Project → Authentication → URL Configuration
2. Add to **Site URL:**
   ```
   https://admin.jamkaapcl.com
   ```
3. Add to **Redirect URLs:**
   ```
   https://admin.jamkaapcl.com/**
   https://admin.jamkaapcl.com
   ```
4. Save changes

---

## Step 6 — Verify deployment checklist

- [ ] Site loads at `https://admin.jamkaapcl.com`
- [ ] Login works for both demo users
- [ ] Data loads correctly (transactions, customers, items)
- [ ] HTTPS padlock shows (SSL active)
- [ ] Page refresh on any route doesn't give 404

---

## Environment Variables Reference

| Variable                 | Description                       |
| ------------------------ | --------------------------------- |
| `VITE_SUPABASE_URL`      | Your Supabase project URL         |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase anon/public API key |

---

## After Deployment — Run the DB migration

If you haven't yet, run this SQL in **Supabase Dashboard → SQL Editor** to enable custom categories:

```sql
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS custom_categories JSONB NOT NULL DEFAULT '[]'::jsonb;
```

---

## Support

- Vercel docs: https://vercel.com/docs
- Supabase auth config: https://supabase.com/docs/guides/auth#redirect-urls
- Hostinger DNS help: https://support.hostinger.com/en/articles/dns-management
