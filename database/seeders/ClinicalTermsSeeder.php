<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class ClinicalTermsSeeder extends Seeder
{
    public function run(): void
    {
        // Non-breaking: table arrives in a later Phase 0 migration.
        if (! Schema::hasTable('clinical_terms')) {
            return;
        }

        $symptoms = [
            'Fever', 'Cough', 'Headache', 'Chest Pain', 'Shortness of Breath',
            'Nausea / Vomiting', 'Abdominal Pain', 'Diarrhea', 'Dizziness',
            'Fatigue', 'Sore Throat', 'Joint Pain', 'Skin Rash', 'Back Pain', 'Weight Loss',
        ];

        $labFindings = [
            'CBC - Normal', 'CBC - Abnormal',
            'Blood Sugar - Normal', 'Blood Sugar - High',
            'Urine Analysis - Normal', 'Urine Analysis - Abnormal',
            'LFT - Normal', 'LFT - Abnormal',
            'RFT - Normal', 'RFT - Abnormal',
            'Lipid Profile - Normal', 'Lipid Profile - Abnormal',
            'Thyroid - Normal', 'Thyroid - Abnormal',
            'X-Ray - Normal', 'X-Ray - Abnormal',
        ];

        $diagnoses = [
            'URTI', 'LRTI / Pneumonia', 'Bronchitis', 'Asthma', 'Gastritis',
            'UTI', 'Hypertension', 'Diabetes Mellitus', 'Typhoid Fever',
            'Malaria', 'Anemia', 'Allergic Reaction', 'Migraine', 'Fracture', 'Skin Infection',
        ];

        $this->seedCategory('symptom', $symptoms);
        $this->seedCategory('lab_finding', $labFindings);
        $this->seedCategory('diagnosis', $diagnoses);
    }

    private function seedCategory(string $category, array $names): void
    {
        foreach ($names as $index => $name) {
            DB::table('clinical_terms')->updateOrInsert(
                ['category' => $category, 'name' => $name],
                [
                    'sort_order' => $index,
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
            );
        }
    }
}
