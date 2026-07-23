# Sync module

Self-contained "click Sync → DB snapshot + photos upload to server" module.
One codebase, two roles, chosen by `SYNC_ROLE`.

- **client** — the offline clinic install. Has the Sync button / `sync:push`.
- **server** — the central receiver (VPS or shared hosting). Exposes the endpoints.
- **both** — convenient for local testing.

Nothing here touches the database (no migrations). State is file-based. Storage is
content-addressed by SHA-1, so unchanged photos are never re-uploaded or duplicated,
yet every kept version is fully restorable.

## Moving it to another Laravel app
1. Copy the whole `app/Sync/` folder.
2. Add `App\Sync\SyncServiceProvider::class` to `bootstrap/providers.php`.

That's it — no composer changes, no migrations, no route/config edits.

## Environment

### Client (the clinic install)
```
SYNC_ROLE=client
SYNC_SERVER_URL=https://sync.example.com   # base URL of the server deployment
SYNC_CLIENT_ID=clinic-kabul-01             # must match a server entry
SYNC_TOKEN=long-random-secret              # must match the server's secret for this id
# optional:
SYNC_CHUNK_BYTES=4194304                   # upload chunk size (4 MB default)
SYNC_HTTP_TIMEOUT=60
```

### Server (the central receiver)
```
SYNC_ROLE=server
SYNC_SERVER_CLIENTS="clinic-kabul-01:long-random-secret,clinic-herat-02:another-secret"
SYNC_KEEP_VERSIONS=10                       # versions kept per clinic
# optional: SYNC_STORE_PATH=/home/user/sync-store
```

Give each clinic a **different** `SYNC_CLIENT_ID` + `SYNC_TOKEN`. Each clinic's data
is stored in its own folder and a token only ever reaches its own store.

## Usage

- **UI:** the Settings → Sync screen (`/settings/sync`, `App\Http\Controllers\Settings\SyncController`) edits these settings, tests the connection, and runs a sync.
- **Command / cron:** `php artisan sync:push`
- **Restore (non-destructive):** `php artisan sync:pull` downloads the latest version to
  `storage/app/sync-restore/<version>/`. To apply: stop the app, copy `files/` into
  `storage/app`, and replace `database/database.sqlite` with the pulled `database.sqlite`.

### Automatic hourly sync (optional)
Add to the app's schedule (routes/console.php or Console/Kernel):
```php
Schedule::command('sync:push')->hourly();
```

## Endpoints (server role)
```
POST /sync/v1/have          {hashes:[...]} -> {missing:[...]}
POST /sync/v1/object/{hash} chunked upload (X-Chunk-Offset, X-Chunk-Last headers)
GET  /sync/v1/object/{hash} download object
POST /sync/v1/commit        {version, db, files:{rel:hash}, meta} finalize a version
GET  /sync/v1/latest        latest version manifest
```
All require `Authorization: Bearer <token>` (or `X-Sync-Token`).

## Shared hosting (Hostinger Business) notes
- No daemons/binaries needed — pure PHP + filesystem.
- Uploads are chunked (default 4 MB) to stay under `post_max_size` / `max_execution_time`.
- Downloads stream from disk (no big memory spikes).
- Point `SYNC_STORE_PATH` outside `public_html` so snapshots aren't web-accessible.
