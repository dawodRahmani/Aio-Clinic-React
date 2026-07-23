<?php

namespace App\Sync\Support;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;

/**
 * Produces a consistent, single-file copy of the live SQLite database using
 * `VACUUM INTO`. This is WAL-safe (never copy database.sqlite directly while
 * WAL is active) and needs no shell / external binary — works on any host.
 */
class Snapshotter
{
    /**
     * @return array{path: string, hash: string, size: int}
     */
    public function make(): array
    {
        $conn = config('database.default');
        $driver = config("database.connections.$conn.driver");

        if ($driver !== 'sqlite') {
            throw new \RuntimeException("Sync snapshot requires a SQLite connection, got [$driver].");
        }

        $dir = storage_path('app/sync-tmp');
        File::ensureDirectoryExists($dir);

        $target = $dir.'/snapshot-'.now()->format('Ymd-His').'-'.Str::random(6).'.sqlite';

        // VACUUM INTO refuses to overwrite an existing target file.
        if (File::exists($target)) {
            File::delete($target);
        }

        // SQLite accepts forward slashes on every platform; escape single quotes.
        $literal = str_replace(['\\', "'"], ['/', "''"], $target);
        DB::connection($conn)->statement("VACUUM INTO '{$literal}'");

        if (! File::exists($target) || File::size($target) < 1) {
            throw new \RuntimeException('Snapshot failed: output file is empty.');
        }

        return [
            'path' => $target,
            'hash' => sha1_file($target),
            'size' => File::size($target),
        ];
    }
}
