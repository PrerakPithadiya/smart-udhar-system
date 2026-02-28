# 🚀 Deployment Guide — Smart Udhaar System

**Target domain:** `admin.jamkaapcl.com`  
**Domain provider:** Hostinger  
**Recommended hosting:** Vercel (free, fast, zero-config for Vite/React)

---

## Simple Vercel deployment (short version)

If you just want to get the site live on Vercel with your Hostinger domain, follow these steps.

### 1. Prepare the project

- Make sure it runs locally with:

```bash
npm install
npm run dev
```

If it opens correctly on `http://localhost:5173` (or similar), you are ready.

### 2. Put the code on GitHub

- Create a GitHub repo (if you don’t have one).
- Push the whole `smart-udhaar-system` folder to GitHub.

### 3. Deploy to Vercel

1. Go to `https://vercel.com` and sign in.
2. Click **“New Project” → “Import Git Repository”**.
3. Select your GitHub repo.
4. In the project settings Vercel shows:
   - **Framework**: Vite (Vercel usually detects this automatically)
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. Click **Deploy**.  
   Vercel will build your app and give you a URL like `https://your-project-name.vercel.app`.

### 4. Connect your Hostinger domain to Vercel

1. In Vercel: go to your project → **Settings → Domains**.
2. Click **“Add”** and enter `admin.jamkaapcl.com`.
3. Vercel will show a **CNAME** value (for example `cname.vercel-dns.com`).
4. In **Hostinger hPanel**:
   - Go to **Domains → Manage → DNS / DNS Zone**.
   - Add or edit a **CNAME** record:
     - **Host / Name**: `admin`
     - **Value / Points to**: the CNAME Vercel shows (e.g. `cname.vercel-dns.com`)
     - **TTL**: 3600 (or default)
5. Wait 5–30 minutes for DNS to update.
6. Open `https://admin.jamkaapcl.com` in your browser – you should see your Vercel app.

### 5. Backend & database (important)

- This project uses a separate **Node/Express API + Prisma + MySQL** (see `server/index.ts` and `prisma/schema.prisma`).
- For everything to work (login, customers, udhaar, payments), that API must be:
  - Deployed somewhere on the internet (for example a VPS or Node hosting), and
  - Connected to your production MySQL database using `DATABASE_URL` (see `README_DATABASE.md`).
- In production, the frontend expects the API to be reachable at `/api/...` on the same domain or via a configured base URL.
- Once your backend is online and pointing to the correct MySQL database, any user visiting `admin.jamkaapcl.com` will use the live system and data will be stored safely.

---

## Overview

The build pipeline is:

```
npm run build  →  dist/  →  upload to host  →  point domain
```

---

## Step 1 — Set your environment variables

Before building, you need a `.env` file with the MySQL database credentials.

Create a file called `.env` in the project root (`E:\smart-udhaar-system\.env`):

```env
DATABASE_URL=mysql://username:password@host:port/database_name
```

> **Where to find these:**  
> Your MySQL hosting provider → Database settings → Connection string (e.g. `mysql://user:password@host:3306/database`)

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
   - Add `DATABASE_URL`, `JWT_SECRET`, and `JWT_REFRESH_SECRET` as needed for your API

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

## Step 5 — Configure MySQL connection

This is **critical** — without this, login will be blocked on the live domain.

1. Configure your MySQL database connection in your hosting provider's control panel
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
| `DATABASE_URL`           | Your MySQL database connection string |

---

## After Deployment — Run the DB migration

If you haven't yet, run the Prisma migration to enable all features:

```sql
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS custom_categories JSONB NOT NULL DEFAULT '[]'::jsonb;
```

---

## Support

- Vercel docs: https://vercel.com/docs
- MySQL database connection: Configure DATABASE_URL in your environment variables
- Hostinger DNS help: https://support.hostinger.com/en/articles/dns-management
