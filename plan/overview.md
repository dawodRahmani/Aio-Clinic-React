# AIO Clinic (کلینیک آیو) — Overview

An offline-first, desktop-first clinic management system for a small clinic in Afghanistan.
Dari (RTL) is the primary UI language; English is secondary. Currency is AFN.

Converted from the former restaurant management codebase — the accounting core
(ledger, expenses, salaries, employees, finance, reports) was retained; the
restaurant domain (orders/POS/menu/tables/kitchen/inventory) was removed and
replaced with clinic modules.

## Modules

### Core clinical
1. **Patients** — registry with auto patient number (`P-00001`), demographics
   (name, father name, gender, birth date, phone, address, blood group, notes),
   profile page showing visit + appointment history. Patients with history are
   deactivated, never hard-deleted.
2. **Appointments** — schedule per date/time, optional doctor (an employee),
   statuses: `scheduled | completed | cancelled | no_show`. Quick status actions.
3. **Visits & Billing** — a clinical encounter: complaint, diagnosis,
   prescription, fee. `pay` action marks the visit paid and writes an `income`
   ledger entry (this is how clinic revenue enters the accounting system).
   Paid visits are immutable financially (fee locked, deletion blocked).

### Money (retained accounting concept)
4. **Accounting Ledger** — `ledger_entries` is the single source of financial
   truth. Written only through `LedgerService::record()`:
   - `income` / in — visit payments
   - `fund` / in — manual capital injections
   - expense / out — from Expenses
   - `salary` / out — from Salaries
   Running balance, filters, and fund top-ups on the accounting page.
5. **Finance** — monthly view: income vs expenses vs salaries, net profit,
   daily cash flow, expense breakdown, salary overview, 6-month history.
6. **Reports** — date-range reports with previous-period variance: revenue,
   expenses by category, salaries paid, daily income, top doctors, CSV/print.
7. **Expenses** — categorized operating costs (categories are DB-driven).

### People & access
8. **Employees** — staff registry with clinic roles (doctor, nurse,
   receptionist, accountant, manager) and base salary.
9. **Salaries** — monthly salary records (base/bonus/deduction), payment writes
   a `salary` ledger entry. Printable payslip.
10. **Users / Roles / Permissions** — Spatie permissions. Permission groups are
    hardcoded in `config/permissions.php` and seeded; roles are dynamic.

## Future ideas (not built)
- Pharmacy / medicine stock (the old inventory module could be revived for this)
- Lab test orders and results
- Services price list (multiple billable items per visit, invoice lines)
- Patient documents/attachments
- SMS appointment reminders
