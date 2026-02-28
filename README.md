# Smart Udhaar System

A web app for managing udhaar (credit), customers, items, transactions, and payments. Built with React (Vite), Node/Express, Prisma, and MySQL.

## Prerequisites

- **Node.js** (v18 or newer)
- **MySQL** (8.0+)

## Quick start

1. **Clone and install**

   ```bash
   git clone https://github.com/PrerakPithadiya/smart-udhar-system.git
   cd smart-udhar-system
   npm install
   ```

2. **Environment**

   - Copy `.env.example` to `.env`
   - Set `DATABASE_URL` to your MySQL connection string
   - Set `JWT_SECRET` and `JWT_REFRESH_SECRET` (use long random strings in production)
   - Optionally set `GEMINI_API_KEY` for the Dashboard AI Assistant

3. **Database**

   ```bash
   npx prisma migrate deploy
   ```

   Or for development (creates migrations):

   ```bash
   npx prisma migrate dev
   ```

4. **Run the app**

   - **Terminal 1 – API server:**  
     `npm run server`  
     (runs at `http://localhost:4000` by default)

   - **Terminal 2 – Frontend:**  
     `npm run dev`  
     (opens at `http://localhost:5173` or similar)

   Use the app in the browser; the frontend talks to the API for all data (MySQL via Prisma).

## Scripts

| Command           | Description                    |
| ----------------- | ------------------------------ |
| `npm run dev`     | Start Vite dev server          |
| `npm run build`   | Build frontend for production  |
| `npm run preview` | Preview production build       |
| `npm run server`  | Start Express API server       |

## Project layout

- `components/` – React UI (auth, pages)
- `context/` – React context (auth, data)
- `controllers/`, `middleware/` – API auth and request handling
- `lib/` – API client, auth helpers, DB client
- `server/` – Express API (auth, customers, items, transactions, payments)
- `services/` – Data access (Prisma)
- `prisma/` – Schema and migrations

## Deployment

See **[DEPLOYMENT.md](./DEPLOYMENT.md)** for deploying the frontend (e.g. Vercel) and connecting your Hostinger domain. The API and MySQL must be deployed and configured separately for full functionality.

## Database and setup

- **[DATABASE_SETUP.md](./DATABASE_SETUP.md)** – Database setup and schema overview  
- **[.env.example](./.env.example)** – Required environment variables (copy to `.env`; never commit `.env`)

## License

Private / use as per your terms.
