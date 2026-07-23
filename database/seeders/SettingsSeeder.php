<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class SettingsSeeder extends Seeder
{
    public function run(): void
    {
        // Non-breaking: skip if the table hasn't been migrated yet.
        if (! Schema::hasTable('settings')) {
            return;
        }

        $specialtyLines = json_encode([
            'متخصص داخله اطفال و ایکوکاردیولوژست',
            'تحصیلات خصوصی در شفاخانه PIMS اسلام آباد پاکستان',
        ], JSON_UNESCAPED_UNICODE);

        $phones = json_encode([
            ['number' => '0773133826', 'type' => 'phone'],
            ['number' => '07688626221', 'type' => 'whatsapp'],
        ], JSON_UNESCAPED_UNICODE);

        $existing = DB::table('settings')->first();

        if ($existing) {
            // Re-running the seeder also refreshes legacy rows (branding only).
            DB::table('settings')->where('id', $existing->id)->update([
                'header_text' => 'هوالشافی',
                'clinic_name_dari' => 'کلینیک سراپا جمیل خالد',
                'doctor_name_dari' => 'داکتر عبدالجمیل مومند',
                'specialty_lines' => $specialtyLines,
                'phones' => $phones,
                'footer_note' => 'نوت: در مراجعه بعدی نسخه را با خود داشته باشید.',
                'updated_at' => now(),
            ]);

            return;
        }

        // Singleton settings row.
        DB::table('settings')->insert([
            'clinic_name' => 'My Clinic',
            'header_text' => 'هوالشافی',
            'clinic_name_dari' => 'کلینیک سراپا جمیل خالد',
            'doctor_name_dari' => 'داکتر عبدالجمیل مومند',
            'specialty_lines' => $specialtyLines,
            'clinic_address' => 'بازار کمپینی، روبروی چوک، دروازه شهرک باغ داود جان، منزل دوم',
            'phone_number' => '0773133826',
            'phones' => $phones,
            'email' => 'info@example.com',
            'footer_note' => 'نوت: در مراجعه بعدی نسخه را با خود داشته باشید.',
            'calendar_type' => 'shamsi',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }
}
