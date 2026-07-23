<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class DrugFormsSeeder extends Seeder
{
    public function run(): void
    {
        // Non-breaking: table arrives in a later Phase 0 migration.
        if (! Schema::hasTable('drug_forms')) {
            return;
        }

        $forms = [
            ['name' => 'tablet',   'name_dari' => 'قرص'],
            ['name' => 'capsule',  'name_dari' => 'کپسول'],
            ['name' => 'syrup',    'name_dari' => 'شربت'],
            ['name' => 'ampoule',  'name_dari' => 'آمپول'],
            ['name' => 'drops',    'name_dari' => 'قطره'],
            ['name' => 'ointment', 'name_dari' => 'پماد'],
            ['name' => 'cream',    'name_dari' => 'کرم'],
            ['name' => 'spray',    'name_dari' => 'اسپری'],
            ['name' => 'powder',   'name_dari' => 'پودر'],
            ['name' => 'other',    'name_dari' => 'سایر'],
        ];

        foreach ($forms as $index => $form) {
            DB::table('drug_forms')->updateOrInsert(
                ['name' => $form['name']],
                [
                    'name_dari' => $form['name_dari'],
                    'sort_order' => $index,
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
            );
        }
    }
}
