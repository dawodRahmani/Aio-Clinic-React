<?php

namespace App\Sync\Services;

use Illuminate\Support\Facades\File;

/**
 * Server-side storage. Content-addressed: each object is stored once under its
 * SHA-1, so unchanged photos are never duplicated across versions. A version is
 * just a manifest mapping relative paths -> object hashes, which keeps every
 * version fully restorable while using minimal disk.
 *
 * Pure filesystem + PHP — no shell, no binaries, no database. Runs on shared
 * hosting (Hostinger Business) as-is.
 */
class SyncServer
{
    public function __construct(
        private string $storePath,
        private int $keepVersions = 10,
    ) {}

    private function clientDir(string $clientId): string
    {
        $safe = preg_replace('/[^A-Za-z0-9_\-]/', '_', $clientId);

        return rtrim($this->storePath, '/\\').'/'.$safe;
    }

    private function safeHash(string $hash): string
    {
        if (! preg_match('/^[a-f0-9]{40}$/i', $hash)) {
            throw new \InvalidArgumentException('Invalid object hash.');
        }

        return strtolower($hash);
    }

    private function objectPath(string $clientId, string $hash): string
    {
        $hash = $this->safeHash($hash);

        return $this->clientDir($clientId).'/objects/'.substr($hash, 0, 2).'/'.$hash;
    }

    public function hasObject(string $clientId, string $hash): bool
    {
        return File::exists($this->objectPath($clientId, $hash));
    }

    /** Which of $hashes are missing on the server. */
    public function missing(string $clientId, array $hashes): array
    {
        $missing = [];
        foreach ($hashes as $hash) {
            try {
                if (! $this->hasObject($clientId, $hash)) {
                    $missing[] = strtolower($hash);
                }
            } catch (\Throwable) {
                // Ignore malformed hashes.
            }
        }

        return array_values(array_unique($missing));
    }

    /** Append a chunk to a temp object; verify SHA-1 and finalize when $last. */
    public function receiveChunk(string $clientId, string $hash, string $data, int $offset, bool $last): void
    {
        $hash = $this->safeHash($hash);

        $tmpDir = $this->clientDir($clientId).'/tmp';
        File::ensureDirectoryExists($tmpDir);
        $tmp = $tmpDir.'/'.$hash.'.part';

        if ($offset === 0 && File::exists($tmp)) {
            File::delete($tmp);
        }

        file_put_contents($tmp, $data, ($offset === 0 ? 0 : FILE_APPEND) | LOCK_EX);

        if (! $last) {
            return;
        }

        $actual = sha1_file($tmp);
        if ($actual !== $hash) {
            File::delete($tmp);
            throw new \RuntimeException("Object hash mismatch (expected $hash, got $actual).");
        }

        $dest = $this->objectPath($clientId, $hash);
        if (File::exists($dest)) {
            File::delete($tmp); // already have it

            return;
        }

        File::ensureDirectoryExists(dirname($dest));
        File::move($tmp, $dest);
    }

    /** Finalize a version. Every referenced object must already be stored. */
    public function commit(string $clientId, array $manifest): array
    {
        $db = $this->safeHash($manifest['db'] ?? '');
        $files = (array) ($manifest['files'] ?? []);
        $version = preg_replace('/[^A-Za-z0-9_\-]/', '_', (string) ($manifest['version'] ?? now()->format('Ymd-His')));

        foreach (array_merge([$db], array_values($files)) as $hash) {
            if (! $this->hasObject($clientId, $hash)) {
                throw new \RuntimeException("Missing object for commit: $hash");
            }
        }

        $record = [
            'version' => $version,
            'db' => $db,
            'files' => $files,
            'meta' => $manifest['meta'] ?? [],
            'committed_at' => now()->toIso8601String(),
        ];

        $verDir = $this->clientDir($clientId).'/versions/'.$version;
        File::ensureDirectoryExists($verDir);
        File::put($verDir.'/manifest.json', json_encode($record, JSON_PRETTY_PRINT));
        File::put($this->clientDir($clientId).'/latest.json', json_encode(['version' => $version], JSON_PRETTY_PRINT));

        $this->prune($clientId);

        return $record;
    }

    public function latest(string $clientId): ?array
    {
        $latestFile = $this->clientDir($clientId).'/latest.json';
        if (! File::exists($latestFile)) {
            return null;
        }

        $version = json_decode(File::get($latestFile), true)['version'] ?? null;
        if (! $version) {
            return null;
        }

        $manifestFile = $this->clientDir($clientId).'/versions/'.$version.'/manifest.json';
        if (! File::exists($manifestFile)) {
            return null;
        }

        return json_decode(File::get($manifestFile), true);
    }

    /** Absolute path to a stored object, for streaming back on pull. */
    public function objectFilePath(string $clientId, string $hash): string
    {
        $path = $this->objectPath($clientId, $hash);
        if (! File::exists($path)) {
            throw new \RuntimeException('Object not found.');
        }

        return $path;
    }

    /** Keep only the newest N versions, then GC objects no version references. */
    private function prune(string $clientId): void
    {
        $versionsDir = $this->clientDir($clientId).'/versions';
        if (! is_dir($versionsDir)) {
            return;
        }

        $versions = collect(File::directories($versionsDir))
            ->sortByDesc(fn ($dir) => basename($dir))
            ->values();

        foreach ($versions->slice($this->keepVersions) as $dir) {
            File::deleteDirectory($dir);
        }

        // Garbage-collect unreferenced objects.
        $referenced = [];
        foreach ($versions->take($this->keepVersions) as $dir) {
            $manifest = json_decode(File::get($dir.'/manifest.json'), true) ?: [];
            if (! empty($manifest['db'])) {
                $referenced[strtolower($manifest['db'])] = true;
            }
            foreach (($manifest['files'] ?? []) as $hash) {
                $referenced[strtolower($hash)] = true;
            }
        }

        $objectsDir = $this->clientDir($clientId).'/objects';
        if (is_dir($objectsDir)) {
            foreach (File::allFiles($objectsDir) as $file) {
                if (! isset($referenced[strtolower($file->getFilename())])) {
                    File::delete($file->getPathname());
                }
            }
        }
    }
}
