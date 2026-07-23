# AIO Clinic — Database Schema (SQLite)

## Clinic domain

### patients
| column | type | notes |
|---|---|---|
| id | pk | |
| code | string(20) unique null | auto `P-00001` after create |
| name | string(100) | |
| father_name | string(100) null | |
| gender | string(10) | `male` / `female` |
| birth_date | date null | |
| phone | string(20) null | |
| address | string null | |
| blood_group | string(5) null | |
| notes | text null | |
| is_active | bool default true | deactivate instead of delete when history exists |

### appointments
| column | type | notes |
|---|---|---|
| id | pk | |
| patient_id | fk patients cascade | |
| doctor_id | fk employees nullOnDelete null | |
| date | date | indexed with status |
| time | string(5) null | `HH:MM` |
| status | string(20) default `scheduled` | scheduled / completed / cancelled / no_show |
| reason | string null | |
| notes | text null | |

### visits
| column | type | notes |
|---|---|---|
| id | pk | |
| patient_id | fk patients cascade | |
| appointment_id | fk appointments nullOnDelete null | |
| doctor_id | fk employees nullOnDelete null | |
| visit_date | date | indexed with status |
| complaint | string null | |
| diagnosis | string null | |
| prescription | text null | |
| fee | decimal(12,2) default 0 | locked after payment |
| status | string(20) default `unpaid` | unpaid / paid |
| paid_at | datetime null | |
| notes | text null | |

## Accounting (retained)

### ledger_entries
Single financial record. Written only via `LedgerService::record()`.
Columns: date, type (`income`/`fund`/expense/`salary`), reference, description,
amount, direction (`in`/`out`), category, fund_type.

Income writers: `VisitController::pay` (VISIT-{id}), `AccountingController::addFund` (FUND-…).
Outflow writers: `ExpenseController`, `SalaryController`.

### expenses / expense_categories
Categorized operating costs, dynamic categories.

### employees / salaries
Employees carry a dynamic role name (matches Spatie role names: doctor, nurse,
receptionist, accountant, manager). Salaries are per-month records with
base/bonus/deduction and paid status; paying writes a `salary` ledger entry.

## Auth & access (retained)
- users (+ is_active, 2FA columns)
- Spatie permission tables; permissions seeded from `config/permissions.php`
  groups: users, patients, appointments, visits, expenses, employees, salaries,
  reports, finance, settings
