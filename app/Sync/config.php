<?php

/*
|--------------------------------------------------------------------------
| Sync module configuration
|--------------------------------------------------------------------------
|
| This file is merged into the "sync" config key by SyncServiceProvider, so
| the whole module stays self-contained — move the app/Sync folder to another
| Laravel app and it carries its own config with it. Override any value with
| the matching environment variable below.
|
*/

$parseClients = function (?string $raw): array {
    $out = [];
    foreach (array_filter(array_map('trim', explode(',', (string) $raw))) as $pair) {
        [$id, $token] = array_pad(explode(':', $pair, 2), 2, null);
        if ($id !== null && $id !== '' && $token !== null && $token !== '') {
            $out[trim($id)] = trim($token);
        }
    }

    return $out;
};

return [

    // Which role this deployment plays: 'client' (offline clinic install with
    // the Sync button), 'server' (central receiver on a VPS / shared host), or
    // 'both' (handy in local dev).
    'role' => env('SYNC_ROLE', 'client'),

    'client' => [
        // Base URL of the server-role deployment, e.g. https://sync.mydomain.com
        'server_url' => rtrim((string) env('SYNC_SERVER_URL', ''), '/'),

        // This clinic's identifier + shared secret (must match a server entry).
        'client_id' => env('SYNC_CLIENT_ID', 'clinic'),
        'token' => env('SYNC_TOKEN', ''),

        // Upload chunk size — kept well under typical shared-hosting
        // post_max_size / upload_max_filesize (default 4 MB).
        'chunk_bytes' => (int) env('SYNC_CHUNK_BYTES', 4 * 1024 * 1024),
        'timeout' => (int) env('SYNC_HTTP_TIMEOUT', 60),

        // Directories whose files get synced (label => absolute path). The label
        // becomes the top folder in the manifest so restore knows where each
        // file belongs. Add x-ray/logo folders here if they live elsewhere.
        'sync_dirs' => [
            'public' => storage_path('app/public'),
        ],
    ],

    'server' => [
        // Where received snapshots + photo objects are stored, per client.
        'store_path' => env('SYNC_STORE_PATH', storage_path('app/sync-store')),

        // How many versions to keep per client before pruning the oldest.
        'keep_versions' => (int) env('SYNC_KEEP_VERSIONS', 10),

        // Authorized clients as "clinic-a:secret1,clinic-b:secret2".
        'clients' => $parseClients(env('SYNC_SERVER_CLIENTS', '')),
    ],

];
