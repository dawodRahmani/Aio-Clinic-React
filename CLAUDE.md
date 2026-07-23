# AIO Clinic - Clinic Management System

## Project Overview
A desktop-first clinic management system (کلینیک آیو) with offline-first architecture. Primary language is **Dari (RTL)** with i18n support (English secondary).

## Tech Stack
- **Backend:** Laravel 12 + PHP 8.2
- **Frontend:** React 19 + TypeScript + Inertia.js
- **UI:** Tailwind CSS v4 + shadcn/ui + Radix UI
- **Database:** SQLite (offline-first, local storage)
- **Auth:** Laravel Fortify (with 2FA support)
- **Build:** Vite 7

## Key Commands
- `composer dev` — Run full dev environment (server + queue + logs + vite)
- `npm run dev` — Vite dev server only
- `npm run build` — Production build
- `npm run lint:check` — ESLint check
- `npm run format:check` — Prettier check
- `npm run types:check` — TypeScript type check
- `php artisan test` — Run PHPUnit tests
- `composer lint` — Run Pint (PHP linter)

## Architecture
- **Monorepo:** React lives inside Laravel via Inertia.js — no separate API needed
- **Frontend pages:** `resources/js/pages/` (Inertia resolves these automatically)
- **Components:** `resources/js/components/` (shadcn/ui components in `ui/` subfolder)
- **Feature modules:** `resources/js/modules/<feature>/{components,types}` — page-specific components live here
- **Layouts:** `resources/js/layouts/`
- **Routes:** `routes/web.php` (main), `routes/settings.php`
- **Controllers:** `app/Http/Controllers/`
- **Models:** `app/Models/`
- **Migrations:** `database/migrations/`

## Modules
- **Patients** — patient registry (code auto-generated as `P-00001`), profile page with visit/appointment history
- **Appointments** — scheduling with doctor (employee) assignment, statuses: scheduled/completed/cancelled/no_show
- **Visits & Billing** — clinical visit records (complaint, diagnosis, prescription) with a fee; the "pay" action records income in the ledger
- **Accounting** — `LedgerEntry` is the single financial record; `LedgerService::record()` is the only writer. Income sources: visit payments (`type=income`) and manual funds (`type=fund`). Outflows: expenses, salaries
- **Finance / Reports** — monthly finance dashboards and date-range reports; income comes from ledger entries, not domain tables
- **Expenses / Employees / Salaries** — operating costs and HR; salary payment also writes to the ledger
- **Users / Roles / Permissions** — Spatie permissions; permission list is hardcoded in `config/permissions.php` and seeded, roles are dynamic. Default roles: admin, manager, doctor, nurse, receptionist, accountant

## Conventions
- Frontend uses `.tsx` files with TypeScript
- RTL layout is default — use logical CSS properties (start/end, not left/right)
- All UI text should use translation keys (`resources/js/i18n/locales/{en,da}/translation.json`), never hardcoded strings
- SQLite is the database — avoid MySQL-specific syntax
- Money amounts are AFN, formatted client-side with `toLocaleString()` + `t('common.currency')`
- Deleting records with financial/medical history is avoided: patients/employees are deactivated instead; paid visits cannot be deleted

## Plan Documents
Detailed implementation plans are in the `plan/` directory:
- `plan/overview.md` — Project overview and module descriptions
- `plan/database-schema.md` — Database table schemas
