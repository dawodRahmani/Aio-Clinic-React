<?php

namespace Database\Seeders;

use App\Models\Employee;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // ── Permissions & Roles (must run before users) ─────────
        $this->call([
            PermissionSeeder::class,
            RoleSeeder::class,
            DoctorUsersSeeder::class,
        ]);

        // ── Admin User ──────────────────────────────────────────
        $admin = User::firstOrCreate(
            ['email' => 'admin@gmail.com'],
            ['name' => 'Admin', 'password' => Hash::make('1234'), 'is_active' => true],
        );
        // super_admin holds every permission — never locked out.
        $admin->syncRoles(['super_admin', 'admin']);

        // ── Employees ───────────────────────────────────────────
        $employees = [
            ['name' => 'داکتر احمد رحمانی', 'role' => 'doctor',       'phone' => '0700000001', 'hire_date' => '2023-01-01', 'base_salary' => 30000],
            ['name' => 'داکتر فاطمه کریمی', 'role' => 'doctor',       'phone' => '0700000002', 'hire_date' => '2023-03-15', 'base_salary' => 28000],
            ['name' => 'زهرا نوری',         'role' => 'nurse',        'phone' => '0700000003', 'hire_date' => '2023-06-01', 'base_salary' => 12000],
            ['name' => 'علی محمدی',         'role' => 'receptionist', 'phone' => '0700000004', 'hire_date' => '2022-11-01', 'base_salary' => 10000],
            ['name' => 'محمد حسینی',        'role' => 'accountant',   'phone' => '0700000005', 'hire_date' => '2024-01-10', 'base_salary' => 15000],
        ];

        foreach ($employees as $emp) {
            Employee::firstOrCreate(
                ['phone' => $emp['phone']],
                array_merge($emp, ['is_active' => true]),
            );
        }

        // ── Reference Data (DCMIS Phase 0) ──────────────────────
        $this->call([
            DrugFormsSeeder::class,
            DrugsSeeder::class,
            ClinicalTermsSeeder::class,
            PrescriptionTemplatesSeeder::class,
            ServicesSeeder::class,
            SettingsSeeder::class,
        ]);
    }
}
