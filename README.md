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
  Opening a corrective ticket marks the asset **down**. Status is then *derived* from the full
  ticket history rather than toggled: an asset stays down while any corrective ticket is still
  open, returns to operational when the last one closes (stamping the service date), and a
  retired asset is never silently revived. Deleting the ticket that was holding an asset down
  releases it too.
- **Parts inventory**: Stock on hand, reorder levels, and a usage/restock log per part, with
  the movement history readable inline. Stock can never be driven negative — the guard is
  enforced in the update's `WHERE` clause, so two technicians logging usage at the same moment
  cannot race past it.
- **CSV reports**: Export the asset register, work order history, and parts inventory. Output
  is UTF-8 with a BOM so Excel reads accents correctly, and user-controlled cells beginning
  `=`, `+`, `-` or `@` are prefixed so spreadsheets never evaluate them as formulas.

## Design

The visual identity is a dark "control room": a near-black cool base, layered translucent
panels rather than outlined boxes, and a single high-voltage signal colour that carries
everything healthy or interactive. Space Grotesk sets headings, JetBrains Mono carries every
figure, asset ID and timestamp, and Inter handles prose.

The palette is semantic rather than decorative — each colour means exactly one thing:

| Token    | Colour    | Meaning                                          |
| -------- | --------- | ------------------------------------------------ |
| `signal` | `#46E5C4` | Healthy, operational, primary action             |
| `flux`   | `#8B7CF6` | Preventive / scheduled work, secondary accent    |
| `warn`   | `#FFB347` | Open tickets, stock at reorder level             |
| `alert`  | `#FF6B5B` | Assets down, critical priority, destructive acts |

Surfaces layer as `deck` (page) → `panel` → `raised` → `overlay`, over a fixed backdrop of two
faint aurora pools and a hairline engineering grid.

Three signature elements carry the identity:

- **The status board** (landing hero and dashboard overview) — an airport-departures treatment
  for live asset status, with a pulsing ring on anything down and a marker that slides in from
  the left edge on hover. The landing-page board is genuinely live: rows flip state on a timer,
  biased towards recovery so it reads as a working plant.
- **The ticket stub** — work order cards use a perforated tear line and a colour-coded spine
  keyed to priority, like a torn maintenance tag.
- **The instrument cluster** — a fleet-readiness gauge whose arc draws itself in, count-up stat
  figures, and a six-month work order trend whose bars grow from the baseline in sequence.

### Motion

All motion is hand-rolled CSS and small React hooks — no animation dependency. Entrances
cascade via a `.reveal` utility driven by a `--d` delay custom property, so staggering a list is
one inline style per item. Everything collapses to a single instant state under
`prefers-reduced-motion: reduce`.

Two rules keep the motion honest rather than decorative:

- Animated figures are gated on an IntersectionObserver **with a timeout fallback**. An observer
  never reports an intersection while the document is hidden, so without the fallback a
  dashboard opened in a background tab would show `0` for every number until the user scrolled.
- Count-ups snap to their value when `document.hidden` is true, because `requestAnimationFrame`
  is paused in a hidden document and the count would otherwise freeze at zero. A correct figure
  with no animation beats an animated wrong one.

Colours and type live in `tailwind.config.ts`; component classes and the motion utilities live
in `app/globals.css`.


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

- **Branding**: colours in `tailwind.config.ts` (`deck`, `panel`, `fg`, `signal`, `flux`,
  `warn`, `alert`), fonts in `app/layout.tsx` (swap the Google Fonts imports), and the mark
  itself in `components/Logo.tsx`.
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
components/           Shell (sidebar, top bar, auth shell, logo) and `ui/` primitives
                     (modal, toast, confirm dialog, status tags, motion, feedback states)
lib/
  prisma.ts          Prisma client singleton
  auth.ts            NextAuth config
  domain.ts          Enums, zod schemas, ranking and the asset-status derivation
  utils.ts           Formatting, CSV, and safe JSON fetch helpers
prisma/schema.prisma   Data model
middleware.ts          Protects /dashboard/* routes
```
