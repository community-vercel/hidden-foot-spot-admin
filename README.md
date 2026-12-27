# Hidden Food Spots — Admin Panel

Next.js (App Router, TypeScript, Tailwind CSS v4) administration panel for the
Hidden Food Spots platform. It consumes the backend API directly
(`/api/v1`) with JWT bearer authentication and silent refresh-token rotation.

## Pages

| Route | Purpose |
|---|---|
| `/dashboard` | Platform statistics, restaurant status bars, recent reservations & registrations |
| `/restaurants` | Listing with search / status / featured filters, feature toggle |
| `/restaurants/[id]` | Approve / reject (with reason) / suspend / back-to-pending, feature toggle, Google Places sync, full profile edit, photos, menu, opening hours, reservation settings, completion checklist |
| `/users` | Role/status/search filters, detail view (including owned restaurants), role & status edits, suspend/activate, delete |
| `/reservations` | All table bookings with status/date/search filters, detail modal, admin confirm/decline/complete/cancel with note |
| `/events` + `/events/[id]` | Event moderation, ticket-type inventory, status changes, links to bookings & translations |
| `/bookings` | Event ticket bookings; cancelling restores ticket inventory on the server |
| `/cuisines` | Cuisine catalogue CRUD (linked cuisines must be deactivated, not deleted) |
| `/reports` | Customer reports queue with review modal (status + admin note) |
| `/content` | Homepage content blocks keyed by `^[a-z0-9_]+$` (upsert by key) |
| `/languages` | Supported languages, default-language switching, add/edit/remove |
| `/translations` | Google Cloud Translation status, cache browser, one-click auto-translate by content type (with force), manual translations with item picker, cache deletion |
| `/audit-logs` | Read-only administrative audit trail with metadata inspector |
| `/settings` | Own profile (name, phone, avatar, preferred language) and password change |
| `/onboarding` | Public restaurant onboarding form (shared access code, save draft, emailed private resume link) — not behind admin login |

## Prerequisites

1. **Backend running** with a migrated + seeded PostgreSQL database:

   ```bash
   cd backend
   cp .env.example .env        # point DATABASE_URL at a UTF-8 encoded database
   npm install
   npm run db:setup            # migrations + seed (admin, 25 cuisines, homepage content, 11 languages)
   npm run dev                 # or npm start — listens on http://localhost:5000
   ```

   > The database **must** be created with UTF-8 encoding, e.g.
   > `createdb -E UTF8 -T template0 hidden_food_spots`, and the password in
   > `DATABASE_URL` must be the real one for your PostgreSQL instance.

2. **This panel:**

   ```bash
   cd admin_web
   npm install
   cp .env.local.example .env.local   # NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1
   npm run dev                        # http://localhost:3000
   ```

## Seeded administrator

| Email | Password |
|---|---|
| `admin@hiddenfoodspots.com` | `Admin@12345` |

Change this password immediately in any shared/deployed environment
(Settings → Change password). The backend refuses to start in production
with the default JWT secrets.

## How it talks to the API

- Base URL: `NEXT_PUBLIC_API_BASE_URL` (default `http://localhost:5000/api/v1`).
  Uploaded images stored as relative `/uploads/...` paths are resolved
  against that origin.
- Auth tokens and the current user are stored in `localStorage`
  (`hfs_admin_auth`). On a 401 the client silently calls
  `POST /auth/refresh` once (shared promise lock) and retries; refresh
  tokens rotate server-side. Logout and password changes revoke all
  refresh tokens on the server.
- Only accounts with the `admin` role can sign in here — any other role is
  rejected client-side after a successful authentication.
- Responses are consumed as `{ success, message, data, meta? }`; list pages
  read `meta.pagination` for paging.

### Security note (trade-off)

Storing tokens in `localStorage` is convenient for a local/internal panel
but is **not** the production-hardened option: any XSS would expose the
tokens. For a public deployment, prefer an httpOnly-cookie session behind
a Next.js route-handler proxy that injects the bearer token server-side.
That change is isolated to `src/lib/api.ts` plus the login/logout flow.

## Google services (optional)

- **Cloud Translation** — set `GOOGLE_TRANSLATE_API_KEY` on the backend to
  enable automatic translation. Without it the translate endpoint returns
  503 and the panel shows a graceful warning; manual translations always work.
- **Google Places sync** — set `GOOGLE_MAPS_API_KEY` on the backend and give
  the restaurant a `googlePlaceId` to use "Sync Google" on the restaurant
  detail page. Otherwise the panel surfaces the backend's friendly error.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Development server on http://localhost:3000 |
| `npm run build` | Production build (type-checks all pages) |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |

## Project structure

```
src/
  app/
    login/                 sign-in (admin-only)
    onboarding/            public restaurant onboarding form (access-code gate)
    (admin)/               authenticated section (sidebar shell + guard)
      dashboard/  restaurants/  users/  reservations/
      events/     bookings/     cuisines/  reports/
      content/    languages/    translations/  audit-logs/  settings/
  components/
    providers.tsx          Auth + Toast contexts
    ui.tsx                 buttons, inputs, badges, modals, tables, pagination…
    shell.tsx              sidebar / topbar layout
  lib/
    api.ts                 API client with refresh-on-401
    types.ts               API row/result types (snake_case as returned)
    format.ts              date/money/image formatters
    constants.ts           status enums, translatable fields, weekdays
```

Backend API documentation lives in `../backend/docs/API.md`.
