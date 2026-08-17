# Torque

A multi-user equipment maintenance & asset management platform: asset registry, work orders
(preventive and corrective), automatic asset status tracking, and parts inventory — with real
login and a shared database per organization.

Built with Next.js 14 (App Router), TypeScript, Tailwind CSS, Prisma, PostgreSQL, and NextAuth.

## Features

- **Auth**: Email/password signup and login (NextAuth, hashed passwords with bcrypt). Each
  signup creates a new "Organization"; all users on that org share the same data, scoped by
  `orgId` on every table.
- **Asset registry**: Category, location, serial number, service dates, and live status
  (operational / down / retired).
- **Work orders**: Preventive or corrective tickets with priority, assignment, and cost.
  Opening a corrective ticket automatically marks the asset **down**; completing it marks the
  asset **operational** again and logs the service date — the asset's status is always derived
  from its real work order history, not hand-maintained.
- **Parts inventory**: Stock on hand, reorder levels, and a usage/restock log per part.
- **CSV reports**: Export the asset register, work order history, and parts inventory.

## Design

The visual identity is deliberately different from a typical SaaS dashboard: a dark graphite
background, an amber/rust accent pair (evoking hazard tape and equipment tags), a condensed
display face (Barlow Condensed) for headings, and a monospace face (JetBrains Mono) for asset
IDs, work order numbers, and timestamps — read like a maintenance shop's paperwork, not a
generic web app. Two signature elements carry this through:

- **The status board** (landing page hero and dashboard overview) — an airport-departures-board
  treatment for live asset status, with a subtle pulse on "down" assets (respecting
  `prefers-reduced-motion`).
- **The ticket stub** — work order cards on the asset detail page use a perforated top border
  and a monospace ticket number (`WO-4F3A9C`), like a torn maintenance tag.

Colors and type live in `tailwind.config.ts` and `app/globals.css` if you want to adjust the
palette for a different client.

## Local setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Create a free Postgres database.** Any of these work well:
   - [Neon](https://neon.tech) (recommended — generous free tier, integrates with Vercel)
   - [Vercel Postgres](https://vercel.com/storage/postgres)
   - [Supabase](https://supabase.com)

   Copy the connection string it gives you.

3. **Configure environment variables**

   ```bash
   cp .env.example .env
   ```

   Fill in:
   - `DATABASE_URL` — your Postgres connection string
   - `NEXTAUTH_SECRET` — run `openssl rand -base64 32` and paste the output
   - `NEXTAUTH_URL` — `http://localhost:3000` for local dev

4. **Push the schema to your database**

   ```bash
   npx prisma db push
   ```

5. **(Optional) Seed demo data**

   ```bash
   npm run db:seed
   ```

   This creates a demo organization you can log into with `demo@torque.app` / `password123`.

6. **Run the dev server**

   ```bash
   npm run dev
   ```

   Visit `http://localhost:3000`.

> Note: `npm install` triggers Prisma's `postinstall` step, which downloads a small query-engine
> binary from Prisma's CDN. This requires normal internet access — it will work on your machine
> and on Vercel's build servers without any extra configuration.

## Deploying to Vercel

1. Push this project to a GitHub repository.
2. In Vercel, click **New Project** and import the repo.
3. Under **Environment Variables**, add:
   - `DATABASE_URL` (same Postgres connection string as above — use the pooled connection
     string if your provider offers one, e.g. Neon's `-pooler` host)
   - `NEXTAUTH_SECRET`
   - `NEXTAUTH_URL` — set this to your production URL, e.g. `https://your-app.vercel.app`
     (you can add this after the first deploy once you know the URL, then redeploy)
4. Deploy. Vercel will run `npm run build`, which runs `prisma generate` then `next build`.
5. After the first deploy, run `npx prisma db push` once (locally, pointed at the production
   `DATABASE_URL`) to create the tables in your production database — or change the build
   command to `prisma generate && prisma db push && next build` if you want schema changes to
   apply automatically on every deploy.

## Customizing for a client / resale

- **Branding**: colors in `tailwind.config.ts` (`ink`, `paper`, `amber`, `rust`, `moss`), fonts
  in `app/layout.tsx` (swap the Google Fonts imports), logo/name in `components/Sidebar.tsx` and
  `app/page.tsx`.
- **Terminology**: "work order" and "asset" generalize well beyond food/industrial equipment —
  this same model fits vehicle fleets, HVAC service companies, or facilities management with
  no schema changes.
- **Roles/permissions**: `User.role` (`admin`/`technician`) is stored but not yet enforced
  anywhere — add checks in the API routes under `app/api/**` if you want to restrict actions
  like deleting assets to admins only.
- **Billing**: no payment integration is included. Stripe Checkout + a `subscriptionStatus`
  field on `Organization` is the natural next step if you want to charge per company.
- **Extending the data model**: add new models (e.g. scheduled preventive maintenance plans,
  technician time logs) to `prisma/schema.prisma`, run `npx prisma db push`, then add matching
  routes under `app/api/` and pages under `app/dashboard/`.

## Project structure

```
app/
  api/               REST endpoints (auth, assets, workorders, parts, reports)
  dashboard/          Protected pages (overview, assets, work orders, parts, reports)
  login/, register/   Public auth pages
  page.tsx            Public marketing/landing page (status board hero)
components/           Sidebar, session provider
lib/                   Prisma client, NextAuth config, shared helpers (incl. ticket numbering)
prisma/schema.prisma   Data model
middleware.ts          Protects /dashboard/* routes
```
