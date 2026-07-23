<?php

namespace App\Sync\Support;

use Illuminate\Support\Facades\File;

/**
 * UI-editable settings for the sync module. Stored as a small JSON file the
 * module owns (not .env), so values can be changed from the Settings screen,
 * take effect on the next request without a config-cache clear, and travel with
 * the module. Env values in config.php remain the fallback defaults.
 */
class SyncConfig
{
    /** Keys the UI is allowed to persist. */
    private const ALLOWED = [
        'role', 'server_url', 'client_id', 'token',
        'chunk_bytes', 'timeout', 'keep_versions', 'server_clients',
    ];

    public function __construct(private string $path) {}

    public static function default(): self
    {
        return new self(storage_path('app/sync-config.json'));
    }

    public function load(): array
    {
        if (! File::exists($this->path)) {
            return [];
        }

        return json_decode(File::get($this->path), true) ?: [];
    }

    public function save(array $values): void
    {
        $clean = array_intersect_key($values, array_flip(self::ALLOWED));

        File::ensureDirectoryExists(dirname($this->path));
        File::put($this->path, json_encode($clean, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
    }

    /**
     * Overlay saved values onto the live "sync" config. Called at provider boot
     * so routes, middleware and services all see the UI-chosen values.
     */
    public function applyToConfig(): void
    {
        $o = $this->load();

        if (! empty($o['role'])) {
            config(['sync.role' => $o['role']]);
        }

        if (isset($o['server_url']) && $o['server_url'] !== '') {
            config(['sync.client.server_url' => rtrim((string) $o['server_url'], '/')]);
        }

        foreach (['client_id', 'token'] as $key) {
            if (isset($o[$key]) && $o[$key] !== '') {
                config(["sync.client.$key" => $o[$key]]);
            }
        }

        if (! empty($o['chunk_bytes'])) {
            config(['sync.client.chunk_bytes' => (int) $o['chunk_bytes']]);
        }

        if (! empty($o['timeout'])) {
            config(['sync.client.timeout' => (int) $o['timeout']]);
        }

        if (isset($o['keep_versions']) && $o['keep_versions'] !== '') {
            config(['sync.server.keep_versions' => (int) $o['keep_versions']]);
        }

        if (! empty($o['server_clients']) && is_array($o['server_clients'])) {
            config(['sync.server.clients' => $o['server_clients']]);
        }
    }
}
