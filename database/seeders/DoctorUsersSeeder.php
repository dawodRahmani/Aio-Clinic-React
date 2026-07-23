<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DoctorUsersSeeder extends Seeder
{
    /**
     * Clinical doctors are Users with the Spatie "doctor" role — these
     * populate the appointments.dentist and patients.assigned_doctor
     * dropdowns. Idempotent (updateOrCreate by email).
     */
    public function run(): void
    {
        $doctors = [
            ['name' => 'داکتر احمد رحیمی',   'email' => 'ahmad.rahimi@clinic.local',   'phone' => '0700000011'],
            ['name' => 'داکتر فاطمه احمدی',  'email' => 'fatima.ahmadi@clinic.local',  'phone' => '0700000012'],
            ['name' => 'داکتر محمود حیدری',  'email' => 'mahmood.haidari@clinic.local', 'phone' => '0700000013'],
            ['name' => 'داکتر مریم صادقی',   'email' => 'maryam.sadeqi@clinic.local',  'phone' => '0700000014'],
        ];

        foreach ($doctors as $doctor) {
            $user = User::updateOrCreate(
                ['email' => $doctor['email']],
                [
                    'name' => $doctor['name'],
                    'phone' => $doctor['phone'],
                    'password' => Hash::make('password'),
                    'is_active' => true,
                ],
            );

            $user->syncRoles(['doctor']);
        }
    }
}
