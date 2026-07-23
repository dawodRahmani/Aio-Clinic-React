<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\Process\Process;
use ZipArchive;

/**
 * Settings → Backup: two focused exports (DCMIS BackupRestore parity).
 *
 *   1. Download the database — a consistent single-file snapshot. Works for
 *      both SQLite (VACUUM INTO) and MySQL/MariaDB (mysqldump).
 *   2. Download the uploaded pictures & files (storage/app/public) as a zip.
 */
class BackupController extends Controller
{
    /** Settings → Backup page props. */
    public function edit(): Response
    {
        $connection = config('database.default');

        return Inertia::render('settings/backup', [
            'database' => [
                'driver' => config("database.connections.$connection.driver"),
                'name' => config('app.name'),
            ],
        ]);
    }

    /**
     * Download a consistent copy of the database.
     * SQLite → VACUUM INTO snapshot; MySQL/MariaDB → mysqldump .sql file.
     */
    public function downloadDatabase(): BinaryFileResponse|RedirectResponse
    {
        $connection = config('database.default');
        $driver = config("database.connections.$connection.driver");

        try {
            $dir = storage_path('app/backup-temp');
            File::ensureDirectoryExists($dir);
            $stamp = now()->format('Ymd-His');

            if ($driver === 'sqlite') {
                $target = $dir.'/database-'.$stamp.'.sqlite';
                if (File::exists($target)) {
                    File::delete($target);
                }

                // VACUUM INTO produces a consistent single-file snapshot even
                // with WAL enabled (never copy database.sqlite directly).
                $literal = str_replace(['\\', "'"], ['/', "''"], $target);
                DB::connection($connection)->statement("VACUUM INTO '{$literal}'");

                return response()
                    ->download($target, 'clinic-database-'.now()->format('Y-m-d').'.sqlite')
                    ->deleteFileAfterSend(true);
            }

            if (in_array($driver, ['mysql', 'mariadb'], true)) {
                $target = $dir.'/database-'.$stamp.'.sql';
                $this->dumpMysql($connection, $target);

                return response()
                    ->download($target, 'clinic-database-'.now()->format('Y-m-d').'.sql')
                    ->deleteFileAfterSend(true);
            }

            return back()->withErrors(['backup' => "Database export is not supported for the '{$driver}' driver."]);
        } catch (\Throwable $e) {
            Log::error('Database download failed: '.$e->getMessage());

            return back()->withErrors(['backup' => 'Database export failed: '.$e->getMessage()]);
        }
    }

    /**
     * Download all uploaded files (storage/app/public) as a ZIP
     * (DCMIS BackupRestore::downloadFiles).
     */
    public function downloadFiles(): BinaryFileResponse|RedirectResponse
    {
        try {
            $source = storage_path('app/public');
            $dir = storage_path('app/backup-temp');
            File::ensureDirectoryExists($dir);

            $zipPath = $dir.'/files-'.now()->format('Ymd-His').'.zip';

            $zip = new ZipArchive;
            if ($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
                return back()->withErrors(['backup' => 'Could not create the files archive.']);
            }

            if (is_dir($source)) {
                $files = new \RecursiveIteratorIterator(
                    new \RecursiveDirectoryIterator($source, \RecursiveDirectoryIterator::SKIP_DOTS)
                );

                foreach ($files as $file) {
                    if (! $file->isDir()) {
                        $abs = $file->getRealPath();
                        $rel = ltrim(str_replace('\\', '/', substr($abs, strlen($source))), '/');
                        $zip->addFile($abs, $rel);
                    }
                }
            }

            // Keep the archive valid even when nothing has been uploaded yet.
            if ($zip->numFiles === 0) {
                $zip->addFromString('README.txt', 'No uploaded files yet.');
            }

            $zip->close();

            return response()
                ->download($zipPath, 'clinic-files-'.now()->format('Y-m-d').'.zip')
                ->deleteFileAfterSend(true);
        } catch (\Throwable $e) {
            Log::error('Files download failed: '.$e->getMessage());

            return back()->withErrors(['backup' => 'Files export failed: '.$e->getMessage()]);
        }
    }

    /**
     * Dump a MySQL/MariaDB database to a .sql file with mysqldump.
     * The password is passed via MYSQL_PWD (never on the command line).
     */
    private function dumpMysql(string $connection, string $target): void
    {
        $cfg = config("database.connections.$connection");

        $command = [
            'mysqldump',
            '--host='.($cfg['host'] ?? '127.0.0.1'),
            '--port='.($cfg['port'] ?? '3306'),
            '--user='.($cfg['username'] ?? 'root'),
            '--single-transaction',
            '--routines',
            '--triggers',
            '--no-tablespaces',
            $cfg['database'],
        ];

        $out = fopen($target, 'w');

        try {
            $process = new Process($command, null, ['MYSQL_PWD' => (string) ($cfg['password'] ?? '')]);
            $process->setTimeout(600);
            $process->run(function ($type, $buffer) use ($out) {
                // Only stdout (the dump) goes to the file; stderr is diagnostics.
                if ($type === Process::OUT) {
                    fwrite($out, $buffer);
                }
            });
        } finally {
            fclose($out);
        }

        if (! $process->isSuccessful()) {
            throw new \RuntimeException(
                'mysqldump failed. Ensure the mysqldump binary is installed and on PATH. '
                .trim($process->getErrorOutput())
            );
        }
    }
}
