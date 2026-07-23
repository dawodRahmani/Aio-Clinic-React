<?php

namespace App\Sync\Services;

use App\Sync\Contracts\Transport;
use App\Sync\Support\FileManifest;
use App\Sync\Support\Snapshotter;
use App\Sync\Support\SyncState;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;

/**
 * Client-side orchestration: snapshot the DB, diff the photo folder, upload only
 * what the server is missing, then commit a new version. Fully idempotent — if a
 * run fails halfway (e.g. internet drops), clicking Sync again just re-uploads
 * whatever is still missing.
 */
class SyncClient
{
    public function __construct(
        private Transport $transport,
        private Snapshotter $snapshotter,
        private FileManifest $manifest,
        private SyncState $state,
    ) {}

    public function push(): array
    {
        $snapshot = null;

        try {
            $prev = $this->state->load();

            // 1) Consistent DB snapshot (WAL-safe).
            $snapshot = $this->snapshotter->make();

            // 2) Manifest of photo dirs, reusing prior hashes where unchanged.
            $built = $this->manifest->build(config('sync.client.sync_dirs', []), $prev['files'] ?? []);

            // 3) hash => source path (photos + the DB snapshot).
            $objects = [];
            foreach ($built['files'] as $file) {
                $objects[$file['hash']] = $file['source'];
            }
            $objects[$snapshot['hash']] = $snapshot['path'];

            // 4) Upload only the objects the server does not already have.
            $missing = $this->transport->have(array_keys($objects));
            $uploaded = 0;
            foreach ($missing as $hash) {
                if (! isset($objects[$hash])) {
                    continue;
                }
                $this->transport->putObject($hash, $objects[$hash]);
                $uploaded++;
            }

            // 5) Commit a new, fully-restorable version.
            $version = now()->format('Ymd-His');
            $files = [];
            foreach ($built['files'] as $rel => $file) {
                $files[$rel] = $file['hash'];
            }

            $this->transport->commit([
                'version' => $version,
                'db' => $snapshot['hash'],
                'files' => $files,
                'meta' => [
                    'client_id' => config('sync.client.client_id'),
                    'app' => config('app.name'),
                    'created_at' => now()->toIso8601String(),
                    'file_count' => count($files),
                    'db_size' => $snapshot['size'],
                ],
            ]);

            // 6) Persist local state (drop the transient 'source' key).
            $persisted = [];
            foreach ($built['files'] as $rel => $file) {
                $persisted[$rel] = [
                    'hash' => $file['hash'],
                    'size' => $file['size'],
                    'mtime' => $file['mtime'],
                ];
            }
            $this->state->save([
                'files' => $persisted,
                'last_version' => $version,
                'last_synced_at' => now()->toIso8601String(),
            ]);

            return [
                'ok' => true,
                'version' => $version,
                'uploaded_objects' => $uploaded,
                'total_files' => count($files),
                'db_size' => $snapshot['size'],
                'synced_at' => now()->toIso8601String(),
            ];
        } catch (\Throwable $e) {
            Log::warning('Sync push failed: '.$e->getMessage());

            return ['ok' => false, 'error' => $e->getMessage()];
        } finally {
            if ($snapshot && File::exists($snapshot['path'])) {
                File::delete($snapshot['path']);
            }
        }
    }

    /**
     * Download the latest server version into a staging folder (non-destructive).
     * Applying it over the live data is a separate, deliberate step — see README.
     */
    public function pull(?string $stageDir = null): array
    {
        try {
            $manifest = $this->transport->latest();
            if (! $manifest) {
                return ['ok' => false, 'error' => 'No version on the server yet.'];
            }

            $stageDir ??= storage_path('app/sync-restore/'.($manifest['version'] ?? 'latest'));
            File::ensureDirectoryExists($stageDir);

            // Database snapshot.
            $this->transport->getObject($manifest['db'], $stageDir.'/database.sqlite');

            // Photos, restored under their original relative paths.
            foreach (($manifest['files'] ?? []) as $rel => $hash) {
                $this->transport->getObject($hash, $stageDir.'/files/'.$rel);
            }

            File::put($stageDir.'/manifest.json', json_encode($manifest, JSON_PRETTY_PRINT));

            return [
                'ok' => true,
                'version' => $manifest['version'] ?? null,
                'stage_dir' => $stageDir,
                'file_count' => count($manifest['files'] ?? []),
            ];
        } catch (\Throwable $e) {
            Log::error('Sync pull failed: '.$e->getMessage());

            return ['ok' => false, 'error' => $e->getMessage()];
        }
    }
}
