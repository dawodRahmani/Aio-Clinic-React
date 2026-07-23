<?php

/**
 * Hardcoded permission list for کلینیک آیو (AIO Clinic).
 * Permissions are seeded from here — never created/deleted via UI.
 * Roles are dynamic and can be managed by admin.
 *
 * Format: 'group' => ['action1', 'action2', ...]
 * Generates permission names like: "group.action"
 *
 * 'literal' holds DCMIS permission names that don't fit the
 * "group.action" shape (multi-dot names like "patient.files.view").
 * The seeder creates both groups-derived and literal permissions.
 */
return [
    'groups' => [
        // ── Original AIO Clinic groups (unchanged) ──────────────
        'users' => ['view', 'create', 'edit', 'delete'],
        'patients' => ['view', 'create', 'edit', 'delete'],
        'appointments' => ['view', 'create', 'edit', 'delete'],
        'visits' => ['view', 'create', 'edit', 'delete'],
        'expenses' => ['view', 'create', 'edit', 'delete'],
        'employees' => ['view', 'create', 'edit', 'delete'],
        'salaries' => ['view', 'create', 'edit', 'delete'],
        // Attendance grid, shifts, holidays & weekly off days.
        'attendance' => ['view', 'manage'],
        'reports' => ['view'],
        'finance' => ['view'],
        'settings' => ['manage'],

        // ── DCMIS catalog (Phase 0 migration, additive) ─────────
        // Dashboard
        'dashboard' => ['view'],

        // Patient management
        'patient' => ['view', 'create', 'edit', 'delete'],

        // Clinical charts & records
        'dental_chart' => ['view', 'edit'],
        'visit_notes' => ['view', 'create', 'edit', 'delete'],
        'ortho' => ['view', 'create', 'edit', 'delete'],
        'perio_chart' => ['view', 'create', 'edit', 'delete'],

        // Prescriptions & catalogs
        'prescription' => ['view', 'create', 'edit', 'delete'],
        'drugs' => ['view', 'create', 'edit', 'delete', 'import'],
        'drug_forms' => ['view', 'manage'],
        'clinical_terms' => ['view', 'manage'],
        'prescription_templates' => ['view', 'manage'],

        // Payments & financials
        'payment' => ['view', 'create', 'edit', 'delete'],
        'expense' => ['view', 'create', 'edit', 'delete'],

        // Appointments (DCMIS singular)
        'appointment' => ['view', 'create', 'edit', 'delete'],

        // Treatment plans
        'treatment_plan' => ['view', 'create', 'edit', 'delete'],

        // Services & laboratory
        'service' => ['view', 'create', 'edit', 'delete'],
        'lab' => ['view', 'create', 'edit', 'delete'],

        // Users, roles & permissions (DCMIS singular)
        'user' => ['view', 'create', 'edit', 'delete'],
        'role' => ['view', 'create', 'edit', 'delete'],
        'permission' => ['view', 'edit'],

        // System administration
        'setting' => ['view', 'edit'],
        'backup' => ['view', 'create', 'download', 'delete', 'restore'],

        // Notifications
        'notification' => ['view', 'create', 'read', 'delete', 'mark_all_read'],

        // Profile
        'profile' => ['view', 'edit'],

        // Runtime-only modules (checked in code, no dedicated seeder in DCMIS)
        'supply_inventory' => ['view', 'create', 'edit', 'delete'],
        'consent_forms' => ['view', 'create', 'edit', 'delete'],
    ],

    // Multi-dot DCMIS permission names (created verbatim by the seeder).
    'literal' => [
        // Patient files
        'patient.files.view',
        'patient.files.create',
        'patient.files.delete',

        // Patient medical history
        'patient.medical_history.view',
        'patient.medical_history.create',
        'patient.medical_history.edit',
        'patient.medical_history.delete',

        // Patient follow-ups
        'patient.follow_ups.view',
        'patient.follow_ups.create',
        'patient.follow_ups.edit',
        'patient.follow_ups.delete',

        // Appointment reminders & notifications
        'appointment.reminders.view',
        'appointment.notifications.view',
        'appointment.notifications.create',
        'appointment.notifications.delete',

        // Expense reports
        'expense.reports.view',
        'expense.reports.export',

        // Laboratory services
        'lab.services.view',
        'lab.services.create',
        'lab.services.edit',
        'lab.services.delete',

        // Laboratory orders
        'lab.orders.view',
        'lab.orders.create',
        'lab.orders.edit',
        'lab.orders.delete',
        'lab.orders.payments.view',
        'lab.orders.payments.create',
        'lab.orders.payments.edit',

        // Role ↔ permission assignment
        'role.permissions.view',
        'role.permissions.assign',

        // Real-time notifications
        'realtime.notifications.view',

        // Reports & analytics (extends the original "reports" group)
        'reports.export',
        'reports.patient.view',
        'reports.financial.view',
        'reports.treatment.view',
    ],
];
