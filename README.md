# Himalaya Keshiki (ヒマラヤ景色)

Bilingual (**Japanese / English**, **¥ JPY / $ USD**) Himalayan trekking, overland 4WD, scenic flight, and cultural tour platform for **Himalaya Keshiki Guide House** (Thamel, Kathmandu).

---

## Architecture

| Layer | Directory | Stack | Default Port |
| --- | --- | --- | --- |
| **Frontend** | `frontend/` | React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, React Router, Lucide React | `5173` |
| **Backend API** | `backend/` | Node.js, Express 5, TypeScript, Prisma ORM, Sharp (WebP), Multer, Nodemailer, pdf-parse | `4000` |
| **Database** | `backend/docker-compose.yml` | PostgreSQL 16 (`himalaya_keshiki_pg`) | `5435` |

### Key Routes
- `/` — Public bilingual homepage (Hero Skyline, Omotenashi Strip, Curated Expedition Showcase, Khumbu Heritage, 9 Regions Slider, Field Standards, Personal Guide Spotlight, Himalayan Journal, Verified Trekker Stories, Photographic Archive, Bespoke Expeditions, FAQs)
- `/trek/:slug` — Full 11-section expedition/tour/flight dossier with interactive elevation profile, 2027 departures, group-tier pricing, and inquiry submission
- `/thamel-dispatch` — Hidden Operations & CMS console for `ADMIN` and `STAFF` operators (not linked on public pages)
- `/dev-studio` — Stealth Bulk PDF Ingestion & Validation Studio (not linked on public pages)
- `/robots.txt` & `/sitemap.xml` — Dynamic SEO endpoints served by the backend

---

## Quick Start (Local Development)

### 1. Start PostgreSQL
From `backend/`:
```bash
docker compose up -d
```
PostgreSQL listens on `localhost:5435` (`himalaya_keshiki`).

### 2. Configure Environment Files
Copy the example env files and fill in your local values:
- `backend/.env` (from `backend/.env.example`):
  - `DATABASE_URL`
  - `JWT_SECRET` (min 16 chars; 64+ chars recommended for production)
  - `FRONTEND_URL` (comma-separated allowed CORS origins, e.g. `http://localhost:5173`)
  - `DEV_STUDIO_ID` and `DEV_STUDIO_PASSWORD_HASH` (bcrypt cost 12 hash)
  - Optional `INITIAL_ADMIN_*` (for initial seeding) and `SMTP_*` (for live email delivery; omitted = console + PostgreSQL `EmailNotificationLog` fallback)
- `frontend/.env` (from `frontend/.env.example`):
  - `VITE_API_URL=http://localhost:4000`

### 3. Install, Migrate & Bootstrap Admin
From `backend/`:
```bash
npm install
npx prisma migrate dev
npx prisma generate
npm run admin:recover -- --username thamel.lead --email dispatch@himalayakeshiki.com --password <STRONG_PASSWORD>
npm run dev:recover -- --id Tool --password <STRONG_DEV_PASSWORD>
```
Start the backend API server:
```bash
npm run dev
```

### 4. Start the Frontend
From `frontend/`:
```bash
npm install
npm run dev
```
Open `http://localhost:5173`.

---

## Available Scripts

### Backend (`backend/package.json`)
- `npm run dev` — Start Express API with `tsx watch` on port `4000`
- `npm run typecheck` — Run `tsc --noEmit`
- `npm run build` — Compile TypeScript to `dist/`
- `npm start` — Start compiled server (`node dist/src/server.js`)
- `npm run prisma:migrate` — Create/apply development migrations
- `npm run migrate:deploy` — Apply pending migrations in production
- `npm run prisma:generate` — Regenerate Prisma Client
- `npm run db:seed` — Seed initial structural sections & sample data
- `npm run db:wipe -- --confirm` — Clean-boot wipe (deletes bookings, reviews, subscribers, expeditions, journal posts, FAQs, and temporary uploads while preserving `OperatorUser`, `SiteSection`, and `SiteSettings`)
- `npm run admin:recover` — Create or reset an `ADMIN` operator account
- `npm run dev:recover` — Set or update `DEV_STUDIO_ID` and `DEV_STUDIO_PASSWORD_HASH` in `backend/.env`
- `npx tsx scripts/localize-expeditions-ja.ts` — Populate/refresh Japanese (`*Ja`) fields across existing expeditions in PostgreSQL

### Frontend (`frontend/package.json`)
- `npm run dev` — Start Vite dev server
- `npm run build` — Run `tsc -b && vite build` to `dist/`
- `npm run preview` — Preview production build locally

---

## Production Deployment

1. **Database:** Run `npm run migrate:deploy` in `backend/` against your production PostgreSQL `DATABASE_URL`.
2. **Build Both Apps:**
   ```bash
   cd frontend && npm run build
   cd ../backend && npm run build
   ```
3. **Single-Host Serving (Optional):** When `NODE_ENV=production`, `backend/src/app.ts` automatically serves `../frontend/dist` with SPA fallback (`index.html`) for all non-`/api` and non-`/uploads` routes.
4. **Split Hosting (Vercel/Netlify + Node):** Set `VITE_API_URL` to your deployed backend URL and set `FRONTEND_URL` on the backend to your exact frontend origin(s).
5. **Uploads Persistence:** Ensure `backend/uploads/` is mounted on persistent storage so WebP images uploaded through the On-Site Visual Photo Manager survive container restarts.
