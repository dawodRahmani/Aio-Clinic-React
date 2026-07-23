<?php

namespace App\Sync\Console;

use App\Sync\Services\SyncClient;
use Illuminate\Console\Command;

class SyncPushCommand extends Command
{
    protected $signature = 'sync:push';

    protected $description = 'Snapshot the SQLite DB + changed photos and upload them to the sync server.';

    public function handle(SyncClient $client): int
    {
        $this->info('Starting sync push…');
        $result = $client->push();

        if ($result['ok'] ?? false) {
            $this->info("Synced version {$result['version']} — uploaded {$result['uploaded_objects']} object(s), {$result['total_files']} file(s).");

            return self::SUCCESS;
        }

        $this->error('Sync failed: '.($result['error'] ?? 'unknown error'));

        return self::FAILURE;
    }
}
