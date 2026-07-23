<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class DrugsSeeder extends Seeder
{
    public function run(): void
    {
        // Non-breaking: table arrives in a later Phase 0 migration.
        if (! Schema::hasTable('drugs')) {
            return;
        }

        $drugs = [
            // Antibiotics
            ['name' => 'آموکسیل',         'generic_name' => 'Amoxicillin',             'form' => 'کپسول', 'strength' => '500mg'],
            ['name' => 'آگمنتین',         'generic_name' => 'Amoxicillin/Clavulanate', 'form' => 'قرص',   'strength' => '625mg'],
            ['name' => 'سیپروفلوکساسین',  'generic_name' => 'Ciprofloxacin',           'form' => 'قرص',   'strength' => '500mg'],
            ['name' => 'مترونیدازول',     'generic_name' => 'Metronidazole',           'form' => 'قرص',   'strength' => '250mg'],
            ['name' => 'اریترومایسین',    'generic_name' => 'Erythromycin',            'form' => 'قرص',   'strength' => '500mg'],

            // Diabetes / Cardiology
            ['name' => 'متفورمین',        'generic_name' => 'Metformin',               'form' => 'قرص',   'strength' => '500mg'],
            ['name' => 'گلی‌بن‌کلامید',   'generic_name' => 'Glibenclamide',           'form' => 'قرص',   'strength' => '5mg'],
            ['name' => 'آتنولول',         'generic_name' => 'Atenolol',                'form' => 'قرص',   'strength' => '50mg'],
            ['name' => 'آملودیپین',       'generic_name' => 'Amlodipine',              'form' => 'قرص',   'strength' => '5mg'],
            ['name' => 'انالاپریل',       'generic_name' => 'Enalapril',               'form' => 'قرص',   'strength' => '5mg'],

            // GI
            ['name' => 'اومپرازول',       'generic_name' => 'Omeprazole',              'form' => 'کپسول', 'strength' => '20mg'],
            ['name' => 'رانیتیدین',       'generic_name' => 'Ranitidine',              'form' => 'قرص',   'strength' => '150mg'],
            ['name' => 'متوکلوپرامید',    'generic_name' => 'Metoclopramide',          'form' => 'قرص',   'strength' => '10mg'],

            // Pain / NSAID
            ['name' => 'ایبوپروفن',       'generic_name' => 'Ibuprofen',               'form' => 'قرص',   'strength' => '400mg'],
            ['name' => 'دیکلوفناک',       'generic_name' => 'Diclofenac',              'form' => 'قرص',   'strength' => '50mg'],
            ['name' => 'استامینوفن',      'generic_name' => 'Paracetamol',             'form' => 'قرص',   'strength' => '500mg'],
            ['name' => 'استامینوفن کودک', 'generic_name' => 'Paracetamol',             'form' => 'شربت',  'strength' => '120mg/5ml'],
            ['name' => 'ترامادول',        'generic_name' => 'Tramadol',                'form' => 'کپسول', 'strength' => '50mg'],

            // Respiratory
            ['name' => 'سالبوتامول',      'generic_name' => 'Salbutamol',              'form' => 'اسپری', 'strength' => '100mcg'],
            ['name' => 'بکلومتازون',      'generic_name' => 'Beclomethasone',          'form' => 'اسپری', 'strength' => '250mcg'],

            // Allergy / steroid
            ['name' => 'لوراتادین',       'generic_name' => 'Loratadine',              'form' => 'قرص',   'strength' => '10mg'],
            ['name' => 'ستیریزین',        'generic_name' => 'Cetirizine',              'form' => 'قرص',   'strength' => '10mg'],
            ['name' => 'دگزامتازون',      'generic_name' => 'Dexamethasone',           'form' => 'آمپول', 'strength' => '8mg/2ml'],
            ['name' => 'هیدروکورتیزون',   'generic_name' => 'Hydrocortisone',          'form' => 'کرم',   'strength' => '1%'],

            // Vitamins / supplements
            ['name' => 'فولیک اسید',      'generic_name' => 'Folic Acid',              'form' => 'قرص',   'strength' => '5mg'],
            ['name' => 'فروس سولفات',     'generic_name' => 'Ferrous Sulfate',         'form' => 'قرص',   'strength' => '200mg'],
            ['name' => 'ویتامین D3',      'generic_name' => 'Cholecalciferol',         'form' => 'قرص',   'strength' => '1000IU'],
            ['name' => 'ویتامین C',       'generic_name' => 'Ascorbic Acid',           'form' => 'قرص',   'strength' => '500mg'],
        ];

        foreach ($drugs as $drug) {
            DB::table('drugs')->updateOrInsert(
                ['name' => $drug['name'], 'strength' => $drug['strength']],
                [
                    'generic_name' => $drug['generic_name'],
                    'form' => $drug['form'],
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
            );
        }
    }
}
