<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class ServicesSeeder extends Seeder
{
    public function run(): void
    {
        // Non-breaking: skip if the table hasn't been migrated yet.
        if (! Schema::hasTable('services')) {
            return;
        }

        $services = [
            [
                'code' => 'CONSULT01',
                'name' => 'General Consultation',
                'description' => 'Initial dental check-up and consultation.',
                'base_price' => 20.00,
                'is_active' => true,
            ],
            [
                'code' => 'CLEAN01',
                'name' => 'Teeth Cleaning',
                'description' => 'Professional dental cleaning and plaque removal.',
                'base_price' => 50.00,
                'is_active' => true,
            ],
            [
                'code' => 'FILL01',
                'name' => 'Tooth Filling',
                'description' => 'Cavity filling using composite materials.',
                'base_price' => 75.00,
                'is_active' => true,
            ],
            [
                'code' => 'EXTRACT01',
                'name' => 'Tooth Extraction',
                'description' => 'Simple extraction of a decayed or damaged tooth.',
                'base_price' => 100.00,
                'is_active' => true,
            ],
            [
                'code' => 'WHITEN01',
                'name' => 'Teeth Whitening',
                'description' => 'Cosmetic teeth whitening procedure.',
                'base_price' => 120.00,
                'is_active' => true,
            ],
        ];

        foreach ($services as $service) {
            DB::table('services')->updateOrInsert(
                ['code' => $service['code']],
                [
                    'name' => $service['name'],
                    'description' => $service['description'],
                    'base_price' => $service['base_price'],
                    'is_active' => $service['is_active'],
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
            );
        }
    }
}
