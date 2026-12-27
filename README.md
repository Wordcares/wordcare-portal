# Wordcare Client & Student Application Tracking Portal

The client portal and admin system for **Wordcare Immigration & Education** (Wordcare Consultants SMC-PVT Ltd, Lahore).

- **Clients** log in with their passport number to follow their applications: progress, timeline, documents, attestation, appointments, payments and notifications.
- **Employees** manage everything at `/admin`.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · shadcn-style components · Lucide icons · Supabase (Postgres, Auth, private Storage) · Recharts · Vercel.

> **No coding experience?** Follow the step-by-step setup guide (shared separately, also in `docs/SETUP-GUIDE.md`). You only copy, paste and click.

---

## What's included

| Area | Pages |
|---|---|
| Public | Home, Apply (study, visit and immigration forms), chat assistant and counsellor WhatsApp buttons, Client Login, Forgot / Reset Password, Contact, Privacy Policy, Terms & Conditions |
| Client portal | Dashboard, My Applications, Application details (progress ring and breakdown), Timeline and history, Documents and attestation (with secure upload), Appointments, Payments, Notifications, Contact Wordcare, Change Password |
| Admin (`/admin`) | Dashboard (12 statistics and 4 charts), Applications Received (public forms), Clients (search, filters, register, edit, passport, login create/reset, activate/deactivate, photo), Applications (filters, create, full case management in 7 tabs), Appointments, Payments, Messages, Workflows editor, Settings (countries, subcategories, document checklists), Employees and roles, Audit log, My Password |

The full specification, including the Sections 17+ that were missing from the brief, is in [`docs/SPEC-SECTIONS-17-PLUS.md`](docs/SPEC-SECTIONS-17-PLUS.md).

## Project structure

```
app/
  (public)/        home, login, forgot/reset password, contact, privacy, terms
  (portal)/        client area (protected)
  admin/login      employee login
  admin/(panel)/   admin area (protected, role-checked)
  api/auth/        secure passport login and password-reset endpoints
  api/files/       permission-checked file downloads (signed URLs)
  auth/            email-link confirmation and logout
components/        UI components (progress ring, timeline, tables, forms…)
lib/               Supabase clients, auth helpers, passport hashing, progress maths
supabase/
  setup.sql        everything below in ONE file, for the Supabase SQL editor
  migrations/      0001 schema · 0002 security (RLS + storage) · 0003 seed data · 0004 public application forms
  bootstrap_admin.sql   makes the first Super Admin
  tests/           database behaviour tests
tests/             unit tests
proxy.ts           session refresh and route protection (Next.js 16 "proxy")
```

## Running it on your own computer (developers)

```bash
npm install
cp .env.example .env.local   # fill in your Supabase values
npm run dev                  # http://localhost:3000
```

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build with type checking |
| `npm test` | Unit tests (progress maths, passport handling) |
| `npm run db:test` | Database tests against a local Postgres (`PGHOST`, `PGPORT`) |

## Deployment (summary)

1. Create a Supabase project. Run `supabase/setup.sql` in the SQL Editor.
2. In Supabase, go to **Authentication → Sign In / Providers** and turn **off** "Allow new users to sign up".
3. In **Authentication → URL Configuration**, set the Site URL to `https://portal.wordcares.com`.
4. In **Authentication → Emails → Reset Password**, set the link to:
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`
5. Create your own user under **Authentication → Users**, then run `supabase/bootstrap_admin.sql` with your email.
6. Import the repository into Vercel and add the environment variables from `.env.example`.
7. Add the domain `portal.wordcares.com` in Vercel, then create the CNAME record it shows at your domain provider.

## Application forms, WhatsApp and chat assistant

- An existing portal needs `supabase/migrations/0004_application_requests.sql` run **once** in the Supabase SQL Editor before the forms can save. New installs get it from `setup.sql`.
- Forms: `/apply/study`, `/apply/visit`, `/apply/immigration`. Add `?country=Italy` to preselect a destination. Questions are in `lib/application-form.ts`; destinations and services come from Admin → Settings.
- WhatsApp numbers are in `lib/whatsapp.ts`.
- The chat assistant appears after `ANTHROPIC_API_KEY` is added in Vercel and the site is redeployed. What it may say is in `lib/chat.ts`. `CHAT_DAILY_LIMIT` caps replies per 24 hours (default 300). It cannot read any client's case.

## Security notes

- Never commit `.env.local`. Never expose `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY` or `PASSPORT_HASH_SECRET`.
- **Never change `PASSPORT_HASH_SECRET` after launch.** Every client login depends on it.
- Row Level Security is enabled on every table. Permissions are checked in both the server code and the database.
