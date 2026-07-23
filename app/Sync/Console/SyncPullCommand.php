<?php

namespace App\Sync\Console;

use App\Sync\Services\SyncClient;
use Illuminate\Console\Command;

class SyncPullCommand extends Command
{
    protected $signature = 'sync:pull {--dir= : Staging directory to download into}';

    protected $description = 'Download the latest snapshot + photos from the sync server into a staging folder (non-destructive).';

    public function handle(SyncClient $client): int
    {
        $result = $client->pull($this->option('dir') ?: null);

        if ($result['ok'] ?? false) {
            $this->info("Pulled version {$result['version']} ({$result['file_count']} files) into:");
            $this->line('  '.$result['stage_dir']);
            $this->newLine();
            $this->warn('This is a staging copy. To restore: stop the app, copy files/ into storage/app,');
            $this->warn('and replace database/database.sqlite with the pulled database.sqlite.');

            return self::SUCCESS;
        }

        $this->error('Pull failed: '.($result['error'] ?? 'unknown error'));

        return self::FAILURE;
    }
}
