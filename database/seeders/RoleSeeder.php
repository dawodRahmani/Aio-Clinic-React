<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class RoleSeeder extends Seeder
{
    public function run(): void
    {
        $all = Permission::pluck('name')->all();

        $rolePermissions = [
            // Full system access — never locked out.
            'super_admin' => $all,

            'admin' => $all,

            // Everything except user/role/permission management,
            // system settings and backups.
            'manager' => array_values(array_filter(
                $all,
                fn ($p) => ! str_starts_with($p, 'users.')
                    && ! str_starts_with($p, 'user.')
                    && ! str_starts_with($p, 'role.')
                    && ! str_starts_with($p, 'permission.')
                    && ! str_starts_with($p, 'setting.')
                    && ! str_starts_with($p, 'backup.')
                    && $p !== 'settings.manage',
            )),

            'doctor' => [
                // ── Original AIO Clinic assignments ─────────────
                'patients.view',
                'appointments.view', 'appointments.edit',
                'visits.view', 'visits.create', 'visits.edit',

                // ── DCMIS doctor matrix (merged) ────────────────
                'dashboard.view',

                // Patient management (full access for medical care)
                'patient.view', 'patient.create', 'patient.edit',
                'patient.files.view', 'patient.files.create',
                'patient.medical_history.view', 'patient.medical_history.create',
                'patient.medical_history.edit', 'patient.medical_history.delete',
                'patient.follow_ups.view', 'patient.follow_ups.create',
                'patient.follow_ups.edit', 'patient.follow_ups.delete',

                // Appointments
                'appointment.view', 'appointment.create', 'appointment.edit',
                'appointment.reminders.view', 'appointment.notifications.view',

                // Treatment plans & prescriptions (full medical access)
                'treatment_plan.view', 'treatment_plan.create', 'treatment_plan.edit', 'treatment_plan.delete',
                'prescription.view', 'prescription.create', 'prescription.edit', 'prescription.delete',

                // Prescription module catalogs (read; admin manages)
                'drugs.view', 'drug_forms.view', 'clinical_terms.view', 'prescription_templates.view',

                // Payments (view only)
                'payment.view',

                // Lab orders (medical staff can manage)
                'lab.orders.view', 'lab.orders.create', 'lab.orders.edit',
                'lab.services.view',

                // Reports (medical)
                'reports.patient.view', 'reports.treatment.view',

                // Notifications
                'notification.view', 'notification.read', 'realtime.notifications.view',

                // Profile
                'profile.view', 'profile.edit',
            ],

            'nurse' => [
                'patients.view', 'patients.create', 'patients.edit',
                'appointments.view', 'appointments.create', 'appointments.edit',
                // DCMIS singular names (appointment routes are gated on these)
                'appointment.view', 'appointment.create', 'appointment.edit',
                'appointment.reminders.view',
                'notification.view', 'notification.read',
                'visits.view',
            ],

            'receptionist' => [
                // ── Original AIO Clinic assignments ─────────────
                'patients.view', 'patients.create', 'patients.edit',
                'appointments.view', 'appointments.create', 'appointments.edit', 'appointments.delete',
                'visits.view', 'visits.create',

                // ── DCMIS receptionist matrix (merged) ──────────
                'dashboard.view',

                // Patient management (limited — no medical history editing)
                'patient.view', 'patient.create', 'patient.edit',
                'patient.files.view', 'patient.files.create',
                'patient.medical_history.view',
                'patient.follow_ups.view',

                // Appointments (full scheduling access)
                'appointment.view', 'appointment.create', 'appointment.edit', 'appointment.delete',
                'appointment.reminders.view', 'appointment.notifications.view',
                'appointment.notifications.create',

                // Payments (full financial transactions)
                'payment.view', 'payment.create', 'payment.edit', 'payment.delete',

                // Lab orders (administrative)
                'lab.orders.view', 'lab.orders.create',
                'lab.orders.payments.view', 'lab.orders.payments.create',

                // Notifications
                'notification.view', 'notification.read', 'realtime.notifications.view',

                // Profile
                'profile.view', 'profile.edit',
            ],

            'accountant' => [
                // ── Original AIO Clinic assignments ─────────────
                'visits.view', 'visits.edit',
                'expenses.view', 'expenses.create', 'expenses.edit', 'expenses.delete',
                'salaries.view', 'salaries.create', 'salaries.edit',
                'employees.view', 'employees.edit',
                'attendance.view', 'attendance.manage',
                'reports.view',
                'finance.view',

                // ── DCMIS accountant matrix (merged) ────────────
                'dashboard.view',

                // Patients & appointments (view only, for billing)
                'patient.view',
                'appointment.view',

                // Financial management (full access)
                'payment.view', 'payment.create', 'payment.edit', 'payment.delete',
                'expense.view', 'expense.create', 'expense.edit', 'expense.delete',
                'expense.reports.view', 'expense.reports.export',

                // Lab payments
                'lab.orders.payments.view', 'lab.orders.payments.create', 'lab.orders.payments.edit',

                // Financial reports
                'reports.financial.view', 'reports.export',

                // Profile
                'profile.view', 'profile.edit',
            ],

            // DCMIS technician — technical support / backups.
            'technician' => [
                'dashboard.view',
                'setting.view',
                'backup.view', 'backup.create', 'backup.download',
                'profile.view', 'profile.edit',
            ],

            // DCMIS read_only — view-only access.
            'read_only' => [
                'dashboard.view',
                'patient.view',
                'patient.files.view',
                'patient.medical_history.view',
                'patient.follow_ups.view',
                'appointment.view',
                'appointment.reminders.view',
                'treatment_plan.view',
                'prescription.view',
                'payment.view',
                'expense.view',
                'service.view',
                'lab.view', 'lab.services.view', 'lab.orders.view',
                'reports.view', 'reports.patient.view', 'reports.financial.view', 'reports.treatment.view',
                'notification.view', 'notification.read',
                'profile.view',
            ],
        ];

        foreach ($rolePermissions as $roleName => $permissions) {
            $role = Role::firstOrCreate([
                'name' => $roleName,
                'guard_name' => 'web',
            ]);

            $role->syncPermissions($permissions);
        }
    }
}
