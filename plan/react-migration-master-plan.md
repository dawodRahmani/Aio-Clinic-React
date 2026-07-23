# DCMIS → AIO Clinic — React Migration Master Plan

> **Goal:** Rebuild the existing dental clinic system **DCMIS** (Laravel + Livewire 3 + Blade, at `C:\Users\Rahmani\Desktop\DCMIS\DCMIS`) inside **this** repo (Laravel 12 + React 19 + Inertia + shadcn/ui) — **1:1, exactly like it is**, but with a modern React front-end and a faster stack.



## Locked decisions
| # | Decision | Choice |
|---|---|---|
| 1 | Scope | **Full 1:1 port** — every module, incl. Backup/Restore, offline Sync, prescription template designer, all print/PDF surfaces |
| 2 | Data model | **Port DCMIS's model as-is** — TreatmentPlan → Payment → PaymentItem + separate Lab/Ortho finances. **Replace** the current repo's `Visit` + `LedgerEntry` finance modules |
| 3 | Existing data | **Fresh build now**; write a data-migration script as the final step once schema is locked |
| 4 | Languages | **en + Dari (da) + Pashto (pa)** — add `pa` to the current repo |
| 5 | Auth | **Fortify + existing `auth/*` React pages stay untouched** |

---

## 1. Architecture: how DCMIS maps onto this repo

DCMIS keeps its business logic **inside Livewire components** (validation, actions, data loading). This repo uses **Inertia** (thin controllers return React pages via props; forms POST back to controller actions). So the port is a mechanical-but-real transform:

| DCMIS (Livewire) | This repo (Inertia + React) |
|---|---|
| Livewire component class | **Controller** (`index/show/store/update/destroy` + custom actions) |
| Component public props → Blade | Controller returns `Inertia::render('page', [...props])` |
| `wire:model` + inline `$rules` + `$this->validate()` | React **`useForm`** + **FormRequest** classes (`app/Http/Requests/`) |
| `wire:click="action"` | `router.post/patch(...)` to a named route |
| `abort_unless($user->can('x'), 403)` inline | **`permission:` route middleware** + `can()` hook in React (both already used here) |
| Blade + Alpine widgets | React components in `resources/js/modules/<feature>/components/` |
| `wire:poll.30s` (waiting room, calendar) | Inertia **polling** (`router.reload`) or Echo/Reverb (already installed) |
| jQuery persianDatepicker (repeated 12×) | Existing **`shamsi-date-input`** / `lib/date.ts` (already solved here) |

**Reusable module pattern already in this repo** (replicate for every ported module):
```
routes/web.php            → resource routes, permission-gated
app/Http/Controllers/…    → thin Inertia controller
app/Http/Requests/…       → FormRequest validation (NEW dir — DCMIS had none)
app/Models/…              → ported Eloquent model
resources/js/pages/<m>/index.tsx (+ show.tsx)
resources/js/modules/<m>/components/  → <m>-table, <m>-filters, <m>-form-dialog, <m>-delete-dialog
resources/js/modules/<m>/types/       → TS types
i18n/locales/{en,da,pa}/translation.json  → keys for every string
config/permissions.php + RoleSeeder + app-sidebar.tsx  → wire it up
```

---

## 2. Foundations (Phase 0 — do first, everything depends on it)

1. **Remove replaced modules.** Delete the current `Visit`, `LedgerEntry` finance path and their pages (`visits/`, `accounting/`, `finance/` as currently modeled). Keep `Expense`/`ExpenseCategory` (DCMIS has these too) and the `Employee`/`Salary` HR modules (see §7 open item).
2. **Port the data layer** (see §3) — migrations + models with DCMIS's exact schema (including the load-bearing misspellings `treatement_plans`, `treatement_plan_items`).
3. **Permission catalog.** Replace `config/permissions.php` with DCMIS's **~120 granular permissions** (`patient.*`, `dental_chart.*`, `perio_chart.*`, `ortho.*`, `visit_notes.*`, `prescription.*`, `drugs.*`, `lab.*`, `treatment_plan.*`, `payment.*`, `expense.*`, `consent_forms.*`, `supply_inventory.*`, `backup.*`, `setting.*`, `reports.*`, …). Add the runtime-only ones DCMIS forgot to seed: `supply_inventory.edit`, `consent_forms.create/edit/delete`.
4. **Roles** (`RoleSeeder`): adopt DCMIS's **super_admin, admin, doctor, receptionist, accountant, technician, read_only** with the same permission matrices.
5. **Third language.** Add `pa` (Pashto) to `i18n/index.ts` and create `i18n/locales/pa/translation.json`. Both `da` (Dari) and `pa` are **RTL** (already handled). Note: DCMIS never finished Pashto for prescriptions — port en/fa keys and leave pa == fa fallback where fa strings exist. (`fa` → `da` mapping: DCMIS's Farsi file is the Dari source.)
6. **Settings singleton.** Port the `Setting` model (clinic branding, Dari names, logo + Sehat logo, phones JSON, `calendar_type` default `shamsi`). The clinic-settings page already exists here — extend it.
7. **Shamsi/Gregorian + Persian-digit input** — already solved (`lib/date.ts`, `shamsi-date-input`, `shamsi-month-input`). Add a small **Persian/Arabic digit normalizer** for numeric inputs (DCMIS's `data-convert-numbers` behavior).
8. **Currency.** DCMIS hardcodes **AFG**. Keep AFG but read it from Settings so it's configurable (small improvement, not a behavior change).
9. **Storage disks.** Public-disk folders: `patient-photos/`, `expense-receipts/`, patient files, prescription template logos/header/footer images.
10. **PDF/print strategy** (see §6).
11. **Missing shadcn primitives to add:** `tabs`, `switch`, `progress`, `command` (for type-aheads), optionally `form`. (Current repo lacks these.)

---

## 3. Data layer to port (models + migrations, DCMIS-exact)

**Core:** users (+phone, soft-deletes, 2FA), patients (+conditions, pain-history, files, medical-histories), services, settings.
**Scheduling:** appointments (calendar + check-in fields), follow_ups, visit_notes.
**Treatment & billing:** `treatement_plans`, `treatement_plan_items` (discounts), payments (6 money fields + status), payment_items. *(misspelling preserved)*
**Clinical charts:** dental_charts + dental_chart_teeth (JSON conditions), perio_charts + perio_chart_teeth (6-point JSON), ortho_records + ortho_visits.
**Prescriptions:** prescriptions (JSON vitals/symptoms/lab_findings/diagnoses + walk-in fields), prescription_items, prescription_templates (designer), drugs, drug_forms, clinical_terms.
**Lab:** laboratories, lab_services, lab_orders, lab_order_items, lab_payments, lab_invoices, lab_invoice_items.
**Consent:** consent_templates, patient_consents.
**Supplies:** supply_items, supply_transactions.
**Finance:** expenses (+ approval workflow, receipt), expense_categories (dynamic, slug-joined).
**System:** notifications (DB), Spatie perm tables.

**Business logic / model events to preserve exactly:**
- `Patient::generatePatientCode()`; auto sequential `patient_number`.
- Treatment-plan create → **auto-creates the Payment** row; edit recalculates it (keeps `paid_amount`).
- `Payment::updatePaymentStatus()` (pending/partial/completed); discount = flat + % of `original_amount`.
- `LabPayment::created` → updates parent order `paid_amount`/`balance_due`/status; `LabOrder::markDelivered()` → auto-generates invoice.
- `SupplyItem::addStock/removeStock` → transaction ledger + denormalized `current_stock`.
- `DentalChart::getOrCreateForPatient` (one chart per patient).
- Numbering: `RX-000123`, `LO-YmdHis`, `LI-YmdHis`.
- Soft deletes on: users, patients, treatement_plans/items, payments/payment_items, expenses.

**⚠ Watch-items (verify against real DB before data migration):** model↔migration mismatches in DCMIS — `appointments.service_id`, `patients.date_of_birth`/`national_id`, `patient_files.uploaded_by`, `payment_items.payment_method` are in `$fillable` but **have no column**. Drop these dead fields in the port.

---

## 4. Module port plan (phased)

Each module = controllers + FormRequests + React page(s) + module components + permissions + i18n. Ordered by dependency and value.

### Phase 1 — Patient core & registry
- **Patients list + registration** (`ManagePatients`): filters (search + Shamsi date range), create/edit dialog with photo upload, **medical/treatment/habit checklists**, **pain-history** block, notes. → `patients/index.tsx` + `patient-{table,filters,form-dialog,delete-dialog}` (partly exists — extend to full DCMIS fields).
- **Patient profile hub** (`PatientShow`): header card + details grid + **12-tab** shell + Download-Report modal. → `patients/show.tsx` with a tab component per §4.2 below.

### Phase 2 — Appointments (the "3 places must behave identically" requirement)
DCMIS books appointments in **3 places** — all must share one create action + one slot-collision check:
1. **Appointment booking page** (`AppointmentBooking`) with Patient **Context Panel**.
2. **Appointment Calendar** (`AppointmentCalendar`) — day/week grid, click-slot-to-book, 10–30s refresh, 7 status colors.
3. **Patient profile → Appointments tab** (`PatientAppointments`).
Plus **Waiting Room** kanban (`WaitingRoom`) — Expected→Waiting→In Chair→Completed, walk-in add, check-in timestamps. And **Appointment Reminders** (24h list + navbar dropdown) and **Notifications** (DB notifications + navbar bell). Backend: one `AppointmentController@store` shared by all three; `SendAppointmentReminders` command (hourly).
> **New requirement from your `plan.md`:** per-appointment **Edit / Send WhatsApp / Send Email** buttons. WhatsApp = `https://wa.me/<patient phone>` click-to-chat (no API). Email = SMTP configured in a **new Settings → SMTP tab** (you paste Hostinger creds), send from `info@shafakhana.af`. → add to Phase 2.

### Phase 3 — Treatment plans & billing
- **Create/Edit plan** (`TreatementPlan`/`EditTreatementPlan`): the signature **service×tooth checkbox matrix per quadrant** (adult/primary/mixed), general/external services, auto-Payment on save.
- **Treatment chart viewer** (`TreatmentShowFixed`): read-only odontogram with per-tooth service/price tooltips + PDF export.
- **Payments tab** (`PatientPayments`): record payment, **manage discount** (% + flat, live preview), download A4 invoice, print **80mm thermal** receipt.

### Phase 4 — Clinical charts (heavy custom widgets)
- **Dental Chart / Odontogram** (`PatientDentalChart`): FDI adult(32)/primary(20), 11 color-coded conditions, per-tooth condition panel + surface notes.
- **Perio Chart** (`PatientPerioCharts`): dated charts, per-tooth 6-point pocket depths (buccal+lingual) with live color rules, bleeding/recession/mobility/furcation, summary stats.
- **Ortho** (`PatientOrthoRecords`): records (bracket type, fees, progress %) + adjustment-visit log.
- **Visit Notes / SOAP** (`PatientVisitNotes`): S/O/P + anesthesia + timeline.

### Phase 5 — Prescriptions (a mini-app)
- **Writer** (`Prescription\Write`): **WYSIWYG paper preview** (A4/A5), existing-patient vs **walk-in** toggle, drug search from catalog + custom-drug modal, symptom/lab/diagnosis **tag chips**, vitals, Save & Print.
- **Catalogs:** Drugs (+ **Excel import**), Drug Forms (reorder), Clinical Data (symptom/lab/diagnosis terms).
- **Template designer** (`Prescription\Templates`): accent colors, header text (هوالشافی), Dari names, specialty lines, phones, logos (clinic + Sehat/MoPH), header/footer images, logo position, paper size, default flag, duplicate.
- **Print page** (`prescription.print`): A4 portrait; **A5 = two copies on A4-landscape**; Vazirmatn font.
- Also the profile **Prescriptions tab** (`PatientPrescriptions`).

### Phase 6 — Lab module
Laboratories CRUD → Lab Services → **Lab Orders** (items with tooth numbers, discount, statuses) → Order Show + **Lab Order Payments** → Lab Invoices; lab payment invoice/report PDFs.

### Phase 7 — Finance & operations
- **Expenses** (`Expenses`): dynamic category tabs, add/edit with receipt upload, **approve/reject workflow**, report export.
- **Financial Report** (`FinancialReport`): presets, Summary + **Aging** tabs, KPIs, by-method / by-type breakdowns, monthly trend chart (recharts — already installed), print.
- **Consent Forms** (`ConsentForms`): template library + signed consents.
- **Supply Inventory** (`SupplyInventory`): items + transactions, stock-in/out, low-stock alerts.
- **Services** CRUD (feeds the treatment matrix).

### Phase 8 — Admin, Settings, System
- **Users / Doctors / Roles / Permissions / Role-Permissions** (mostly exists here — align to DCMIS's granular perms; add **Doctors** name-only records and **verify** action).
- **Settings
### Phase 9 — Backup/Restore & offline Sync (heaviest infra)
- **Backup/Restore**: port `BackupService`/`RestoreService` + `CreateBackupJob`; Settings UI (create/validate/restore/download/delete, download DB / download images).
- **Sync engine** (`app/Sync/*`): content-addressed chunked push/pull, server object store, `sync:push`/`sync:pull`, `SyncPanel`/`SyncSettings` UI, `VerifySyncToken` middleware. This is largely backend — ports as-is; only the two settings panels need React.

### 4.2 Patient-profile tabs (all live under `patients/show.tsx`)
Appointments · Medical History · X-Rays/Files · Follow-Up · Treatment (plans) · Payment · Prescriptions · **Dental Chart** · Visit Notes · **Orthodontics** · **Perio Chart** — plus the header Download-Report modal (section-selectable PDF).

---

## 5. Custom widgets to build (the real front-end effort)
1. **Odontogram** (editable + read-only variants) — FDI adult/primary, condition color system, tooth selection panel.
2. **Treatment tooth-matrix** — service rows × teeth columns × quadrants, checkbox intersections.
3. **Perio spreadsheet grid** — per-tooth 6 measurement points with live color coding, horizontally scrollable per arch.
4. **Appointment calendar** — day/week time grid, click-to-book, status-colored cards, polling.
5. **Waiting-room kanban** — 4 columns, status-advance actions, waited-time.
6. **Prescription WYSIWYG paper editor** — template-themed A4/A5 live preview, drug search, tag chips.
7. **Patient context panel** — booking-time summary (last visit, balance, active plans, medical alerts).
8. **Report builder modal** — per-section All/Specific record pickers → PDF.
9. **Type-aheads** — patient search, doctor search, drug search (use `command`/`searchable-select`).

---

## 6. Print & PDF strategy
DCMIS uses server-side RTL PDFs (`PersianPdfService`, mPDF/dompdf) + standalone browser-print HTML pages. Port as **dedicated print routes** returning minimal Blade/HTML (kept server-side for reliable RTL + Vazirmatn embedding), opened in a new tab from React:
- 80mm **thermal** payment receipt (`size:auto; margin:0`).
- **A4 payment invoice** PDF; **A5/A4 prescription** print (A5 → 2 copies landscape).
- **Patient report** (section-selectable), **expense report**, **lab payment invoice/report**, **treatment-plan** PDF.

---

## 7. Open items / minor decisions (non-blocking)
- **Employees & Salaries + Accounting fund** modules exist in this repo but **not** in DCMIS. Recommendation: **keep** them as a bonus HR layer (DCMIS only had a "Staff" expense category). Confirm when we reach Phase 7.
- DCMIS `path-traversal` in `/backups/download/{file}` — **fix** during the Backup port (validate filename).
- Pashto prescription strings unfinished upstream — ship `pa` = `fa`/`da` fallback for those keys.

---

## 8. Execution model (parallel agents)
- **Fable** = manager + hard builds (custom widgets, WYSIWYG editor, calendar, perio grid, backend logic extraction, planning/synthesis).
- **Opus** = small, well-scoped tasks (CRUD dialogs, i18n key additions, simple tables, model/migration ports, form requests).
- **Parallelism:** foundations (Phase 0) first and mostly sequential; then modules fan out — independent modules built by parallel agents, each following the reusable pattern (§1). A verify/review pass per module before moving on.
- **Definition of done per module:** route + permission-gated controller + FormRequest + React page/components + i18n in en/da/pa + `can()` gating + matches DCMIS behavior + typecheck/lint pass.

---

## 9. Suggested sequencing
Phase 0 → 1 → 2 (+ WhatsApp/Email/SMTP) → 3 → 4 → 5 → 6 → 7 → 8 → 9 → **Data-migration script** (final): map DCMIS DB → new schema, cleaning the dead columns in §3, preserving misspelled table names, re-hashing nothing (users carry over), re-linking stored files.

---

*Generated from a 5-agent parallel analysis of both codebases. Source-of-truth details (full schema, per-component actions, every screen) captured in that analysis; ask to expand any section into its own implementation ticket.*
