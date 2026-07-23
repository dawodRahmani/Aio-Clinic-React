<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Schema;
use PDO;

/**
 * Imports data from the legacy DCMIS (Livewire) SQLite database into this app.
 *
 * The new schema was ported faithfully from DCMIS, so most tables map 1:1.
 * The command copies only the INTERSECTION of source and target columns, so
 * schema deltas are handled automatically:
 *   - new columns (patients.email, settings SMTP fields, ...) stay at their default/null,
 *   - dropped DCMIS dead fields (payment_items.payment_method, ...) are simply not copied.
 *
 * Reference/catalog tables that this app seeds (drug_forms, drugs, clinical_terms,
 * prescription_templates, services, expense_categories, settings) are only replaced
 * when the source actually has rows — otherwise the seeded defaults are kept.
 *
 * Roles/permissions catalogs are NOT copied (this app seeds its own with the same
 * names); user→role assignments are re-created by matching role names.
 *
 * Usage:
 *   php artisan dcmis:import                          # from the default DCMIS path
 *   php artisan dcmis:import --source=/path/to/database.sqlite
 *   php artisan dcmis:import --dry-run                # report only, no writes
 *   php artisan dcmis:import --with-files             # also copy storage/app/public assets
 *   php artisan dcmis:import --source-storage=/path/to/DCMIS/storage/app/public
 */
class ImportDcmisData extends Command
{
    protected $signature = 'dcmis:import
        {--source= : Path to the legacy DCMIS SQLite file (default: ../../DCMIS/database/database.sqlite)}
        {--source-storage= : Path to legacy storage/app/public (for --with-files)}
        {--with-files : Also copy uploaded files (patient photos, receipts, template images)}
        {--dry-run : Report what would be imported without writing}';

    protected $description = 'Import patients, appointments, treatments, payments, etc. from a legacy DCMIS SQLite database';

    /**
     * Domain tables to import, in FK-dependency order (parents before children).
     * Framework tables (cache/jobs/sessions/migrations/*_tokens) and the Spatie
     * roles/permissions catalog are intentionally excluded.
     */
    private const TABLES = [
        // patients & sub-records
        'patients',
        'patient_conditions', 'patient_pain_histories', 'medical_histories', 'patient_files',
        // catalog
        'services',
        // scheduling & notes
        'appointments', 'follow_ups', 'visit_notes',
        // treatment & billing (misspellings preserved)
        'treatement_plans', 'treatement_plan_items', 'payments', 'payment_items',
        // clinical charts
        'dental_charts', 'dental_chart_teeth',
        'perio_charts', 'perio_chart_teeth',
        'ortho_records', 'ortho_visits',
        // prescriptions
        'drug_forms', 'drugs', 'clinical_terms', 'prescription_templates', 'prescriptions', 'prescription_items',
        // lab
        'laboratories', 'lab_services', 'lab_orders', 'lab_order_items', 'lab_payments', 'lab_invoices', 'lab_invoice_items',
        // consent
        'consent_templates', 'patient_consents',
        // supplies
        'supply_items', 'supply_transactions',
        // finance
        'expense_categories', 'expenses',
        // system
        'settings', 'notifications',
    ];

    /** Public storage sub-directories to copy with --with-files. */
    private const STORAGE_DIRS = ['patient-photos', 'patient-files', 'expense-receipts', 'prescription-templates', 'logos'];

    public function handle(): int
    {
        $source = $this->option('source')
            ?: base_path('../../DCMIS/database/database.sqlite');

        if (! is_file($source)) {
            $this->error("Source database not found: {$source}");
            $this->line('Pass --source=/absolute/path/to/DCMIS/database/database.sqlite');

            return self::FAILURE;
        }

        $dry = (bool) $this->option('dry-run');
        $this->info(($dry ? '[DRY RUN] ' : '') . "Importing from: {$source}");

        $src = new PDO('sqlite:' . $source, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
        $sourceTables = $this->sourceTables($src);

        // Disable FK enforcement on the target during bulk load (SQLite).
        if (! $dry) {
            DB::statement('PRAGMA foreign_keys = OFF');
        }

        // Users first (needed for role re-assignment + FKs).
        $summary = [];
        $summary['users'] = $this->importUsers($src, $sourceTables, $dry);

        foreach (self::TABLES as $table) {
            $summary[$table] = $this->importTable($src, $sourceTables, $table, $dry);
        }

        if (! $dry) {
            DB::statement('PRAGMA foreign_keys = ON');
        }

        if ($this->option('with-files')) {
            $this->copyFiles($source, $dry);
        }

        $this->newLine();
        $this->line('<info>Summary</info> (rows imported):');
        foreach (array_filter($summary, fn ($n) => $n !== 0) as $table => $n) {
            $this->line(sprintf('  %-28s %s', $table, $n));
        }
        $this->newLine();
        $this->info(($dry ? '[DRY RUN] No changes written. ' : 'Import complete. ')
            . 'Roles/permissions were seeded, not copied; user role assignments were re-created by name.');

        if (! $dry) {
            $this->warn('Verify a few records in the UI, and re-run `php artisan optimize:clear` if needed.');
        }

        return self::SUCCESS;
    }

    /** @return array<string,bool> set of table names present in the source DB */
    private function sourceTables(PDO $src): array
    {
        $rows = $src->query("SELECT name FROM sqlite_master WHERE type='table'")->fetchAll(PDO::FETCH_COLUMN);

        return array_fill_keys($rows, true);
    }

    /**
     * Copy a table by the intersection of source & target columns, preserving ids.
     * Only replaces the target when the source has rows (keeps seeded defaults otherwise).
     */
    private function importTable(PDO $src, array $sourceTables, string $table, bool $dry): int
    {
        if (! isset($sourceTables[$table]) || ! Schema::hasTable($table)) {
            return 0;
        }

        $srcCols = array_map(fn ($r) => $r['name'], $src->query("PRAGMA table_info(\"$table\")")->fetchAll(PDO::FETCH_ASSOC));
        $dstCols = Schema::getColumnListing($table);
        $cols = array_values(array_intersect($srcCols, $dstCols));

        if ($cols === []) {
            $this->warn("  {$table}: no shared columns, skipped");

            return 0;
        }

        $quoted = implode(', ', array_map(fn ($c) => "\"$c\"", $cols));
        $rows = $src->query("SELECT {$quoted} FROM \"$table\"")->fetchAll(PDO::FETCH_ASSOC);

        if ($rows === []) {
            return 0;
        }

        if ($dry) {
            return count($rows);
        }

        // Replace: clear existing (incl. seeded) rows, then insert the source rows with their ids.
        DB::table($table)->delete();

        foreach (array_chunk($rows, 200) as $chunk) {
            DB::table($table)->insert($chunk);
        }

        return count($rows);
    }

    /**
     * Import users (matching columns, preserving ids + password hashes), then
     * re-create Spatie role assignments by matching the legacy role names.
     */
    private function importUsers(PDO $src, array $sourceTables, bool $dry): int
    {
        if (! isset($sourceTables['users'])) {
            return 0;
        }

        $srcCols = array_map(fn ($r) => $r['name'], $src->query('PRAGMA table_info("users")')->fetchAll(PDO::FETCH_ASSOC));
        $cols = array_values(array_intersect($srcCols, Schema::getColumnListing('users')));
        $quoted = implode(', ', array_map(fn ($c) => "\"$c\"", $cols));
        $users = $src->query("SELECT {$quoted} FROM \"users\"")->fetchAll(PDO::FETCH_ASSOC);

        if ($users === [] || $dry) {
            return count($users);
        }

        // Source users fully replace the seeded users (they carry the real password
        // hashes + ids). Clear Spatie pivots + users first, then insert with ids.
        DB::table('model_has_roles')->where('model_type', User::class)->delete();
        DB::table('users')->delete();
        foreach (array_chunk($users, 200) as $chunk) {
            DB::table('users')->insert($chunk);
        }

        // Re-create role assignments: old model_has_roles → old role name → assignRole on the new user.
        if (isset($sourceTables['model_has_roles']) && isset($sourceTables['roles'])) {
            $roleNames = [];
            foreach ($src->query('SELECT id, name FROM roles')->fetchAll(PDO::FETCH_ASSOC) as $r) {
                $roleNames[$r['id']] = $r['name'];
            }
            $assign = $src->query("SELECT role_id, model_id FROM model_has_roles WHERE model_type LIKE '%User'")->fetchAll(PDO::FETCH_ASSOC);
            foreach ($assign as $row) {
                $name = $roleNames[$row['role_id']] ?? null;
                $user = $name ? User::find($row['model_id']) : null;
                if ($user && \Spatie\Permission\Models\Role::where('name', $name)->exists()) {
                    $user->assignRole($name);
                }
            }
        }

        return count($users);
    }

    private function copyFiles(string $sourceDb, bool $dry): void
    {
        $base = $this->option('source-storage')
            ?: dirname($sourceDb, 2) . '/storage/app/public';

        if (! is_dir($base)) {
            $this->warn("--with-files: legacy storage not found at {$base}; skipping file copy.");

            return;
        }

        $target = storage_path('app/public');
        foreach (self::STORAGE_DIRS as $dir) {
            $from = "{$base}/{$dir}";
            if (! is_dir($from)) {
                continue;
            }
            $this->line("  files: {$dir}" . ($dry ? ' (dry-run)' : ''));
            if (! $dry) {
                File::ensureDirectoryExists("{$target}/{$dir}");
                File::copyDirectory($from, "{$target}/{$dir}");
            }
        }
    }
}
