<?php

namespace App\Sync;

use App\Sync\Console\SyncPullCommand;
use App\Sync\Console\SyncPushCommand;
use App\Sync\Contracts\Transport;
use App\Sync\Services\SyncClient;
use App\Sync\Services\SyncServer;
use App\Sync\Support\FileManifest;
use App\Sync\Support\Snapshotter;
use App\Sync\Support\SyncConfig;
use App\Sync\Support\SyncState;
use App\Sync\Transport\HttpTransport;
use Illuminate\Support\ServiceProvider;

/**
 * Single entry point for the whole sync module. To move the module to another
 * Laravel app: copy the app/Sync folder and add this provider to
 * bootstrap/providers.php. Nothing else is required (no migrations, no composer
 * changes, no edits to routes/config).
 *
 * Ported from DCMIS. The Livewire UI components (SyncPanel / SyncSettings) were
 * replaced by App\Http\Controllers\Settings\SyncController + Inertia props in
 * this Inertia-based app.
 */
class SyncServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->mergeConfigFrom(__DIR__.'/config.php', 'sync');

        $this->app->singleton(SyncConfig::class, fn () => SyncConfig::default());
        $this->app->singleton(SyncState::class, fn () => SyncState::default());
        $this->app->singleton(Snapshotter::class, fn () => new Snapshotter);
        $this->app->singleton(FileManifest::class, fn () => new FileManifest);

        $this->app->singleton(Transport::class, fn () => new HttpTransport(
            baseUrl: (string) config('sync.client.server_url'),
            token: (string) config('sync.client.token'),
            chunkBytes: (int) config('sync.client.chunk_bytes', 4194304),
            timeout: (int) config('sync.client.timeout', 60),
        ));

        $this->app->singleton(SyncClient::class, fn ($app) => new SyncClient(
            $app->make(Transport::class),
            $app->make(Snapshotter::class),
            $app->make(FileManifest::class),
            $app->make(SyncState::class),
        ));

        $this->app->singleton(SyncServer::class, fn () => new SyncServer(
            storePath: (string) config('sync.server.store_path'),
            keepVersions: (int) config('sync.server.keep_versions', 10),
        ));
    }

    public function boot(): void
    {
        // Overlay UI-saved settings onto config before anything reads them.
        $this->app->make(SyncConfig::class)->applyToConfig();

        // Server endpoints exist only when this deployment plays the server role.
        if (in_array(config('sync.role'), ['server', 'both'], true)) {
            $this->loadRoutesFrom(__DIR__.'/routes.php');
        }

        if ($this->app->runningInConsole()) {
            $this->commands([
                SyncPushCommand::class,
                SyncPullCommand::class,
            ]);
        }
    }
}
