<?php

namespace App\Sync\Support;

use Illuminate\Support\Facades\File;

/**
 * File-based local state for the sync client. Deliberately DB-free so the
 * module has zero migrations and drops into any app unchanged.
 */
class SyncState
{
    public function __construct(private string $path) {}

    public static function default(): self
    {
        return new self(storage_path('app/sync-state.json'));
    }

    public function load(): array
    {
        if (! File::exists($this->path)) {
            return [];
        }

        return json_decode(File::get($this->path), true) ?: [];
    }

    public function save(array $state): void
    {
        File::ensureDirectoryExists(dirname($this->path));
        File::put($this->path, json_encode($state, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
    }
}
