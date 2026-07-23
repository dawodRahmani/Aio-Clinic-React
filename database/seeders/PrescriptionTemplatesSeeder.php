<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class PrescriptionTemplatesSeeder extends Seeder
{
    public function run(): void
    {
        // Non-breaking: table arrives in a later Phase 0 migration.
        if (! Schema::hasTable('prescription_templates')) {
            return;
        }

        $this->seedTemplate('clinic-blue', [
            'label' => 'Clinic Blue (A5)',
            'is_default' => true,
            'paper_size' => 'A5',
            'show_default_header' => true,
            'show_default_footer' => true,
            'logo_position' => 'both',
            'header_text' => 'هوالشافی',
            'accent_color' => '#1e3a8a',
            'accent_light' => '#3b82f6',
            'signature_label' => 'امضاء داکتر:',
        ]);

        $this->seedTemplate('clinic-compact', [
            'label' => 'Clinic Compact (A5)',
            'is_default' => false,
            'paper_size' => 'A5',
            'show_default_header' => true,
            'show_default_footer' => true,
            'logo_position' => 'both',
            'header_text' => 'هوالشافی',
            'accent_color' => '#1a2e24',
            'accent_light' => '#c8ddd4',
            'signature_label' => 'امضاء داکتر:',
        ]);
    }

    private function seedTemplate(string $key, array $attributes): void
    {
        // Only write columns that exist (designer columns like
        // show_default_header/logo_position may land in a later migration).
        $columns = Schema::getColumnListing('prescription_templates');

        $attributes = array_intersect_key($attributes, array_flip($columns));

        DB::table('prescription_templates')->updateOrInsert(
            ['key' => $key],
            array_merge($attributes, [
                'created_at' => now(),
                'updated_at' => now(),
            ]),
        );
    }
}
