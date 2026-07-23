<?php

namespace Tests\Feature;

use App\Models\User;
use App\Sync\Http\Middleware\VerifySyncToken;
use App\Sync\Support\SyncConfig;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class Phase9BackupSyncSmokeTest extends TestCase
{
    // NOT RefreshDatabase: its per-test transaction blocks SQLite's
    // `VACUUM INTO` (used by the database export). DatabaseMigrations
    // migrates fresh without a wrapping transaction.
    use DatabaseMigrations;

    /** Original sync-config.json content (null = absent). */
    private ?string $originalSyncConfig = null;

    protected function setUp(): void
    {
        parent::setUp();

        // React pages for this phase arrive in the frontend phase; fake Vite.
        $this->withoutVite();

        $syncConfig = storage_path('app/sync-config.json');
        $this->originalSyncConfig = File::exists($syncConfig) ? File::get($syncConfig) : null;
    }

    protected function tearDown(): void
    {
        // Clean any temp export files this test produced.
        $tmp = storage_path('app/backup-temp');
        if (is_dir($tmp)) {
            foreach (glob($tmp.'/*') ?: [] as $f) {
                @unlink($f);
            }
        }

        // Put the user's sync config back exactly as it was.
        $syncConfig = storage_path('app/sync-config.json');
        if ($this->originalSyncConfig === null) {
            File::exists($syncConfig) && File::delete($syncConfig);
        } else {
            File::put($syncConfig, $this->originalSyncConfig);
        }

        parent::tearDown();
    }

    private function admin(): User
    {
        $this->seed();
        $u = User::factory()->create();
        $u->assignRole(Role::findByName('super_admin'));

        return $u;
    }

    // ── Backup page + exports ──────────────────────────────────

    public function test_backup_page_exposes_the_database_driver(): void
    {
        $admin = $this->admin();

        $page = $this->actingAs($admin)->get('/settings/backup')->assertOk()->viewData('page');
        $this->assertSame('settings/backup', $page['component']);
        $this->assertArrayHasKey('database', $page['props']);
        $this->assertSame('sqlite', $page['props']['database']['driver']);
    }

    public function test_download_database_serves_a_sqlite_snapshot(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)
            ->get('/settings/backup/database')
            ->assertOk()
            ->assertHeader('content-disposition', 'attachment; filename=clinic-database-'.now()->format('Y-m-d').'.sqlite');
    }

    public function test_download_files_serves_a_zip(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)
            ->get('/settings/backup/files')
            ->assertOk()
            ->assertHeader('content-disposition', 'attachment; filename=clinic-files-'.now()->format('Y-m-d').'.zip');
    }

    // ── Sync: settings persistence (no .env editing) ───────────

    public function test_sync_settings_save_to_json_config_and_reflect_in_props(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)->post('/settings/sync', [
            'role' => 'client',
            'server_url' => 'https://sync.example.com/',
            'client_id' => 'clinic-kabul-01',
            'token' => 'super-secret-token',
            'keep_versions' => 7,
            'server_clients_text' => "clinic-kabul-01:super-secret-token\nclinic-herat-02:other-secret",
        ])->assertRedirect()->assertSessionHasNoErrors()->assertSessionHas('success');

        // Persisted to storage/app/sync-config.json (never .env).
        $saved = json_decode(File::get(storage_path('app/sync-config.json')), true);
        $this->assertSame('client', $saved['role']);
        $this->assertSame('https://sync.example.com', $saved['server_url']); // trailing slash trimmed
        $this->assertSame('clinic-kabul-01', $saved['client_id']);
        $this->assertSame(7, $saved['keep_versions']);
        $this->assertSame(
            ['clinic-kabul-01' => 'super-secret-token', 'clinic-herat-02' => 'other-secret'],
            $saved['server_clients'],
        );

        // Page props expose the documented sync contract.
        $page = $this->actingAs($admin)->get('/settings/sync')->assertOk()->viewData('page');
        $this->assertSame('settings/sync', $page['component']);
        $sync = $page['props']['sync'];
        foreach (['role', 'server_url', 'client_id', 'token', 'keep_versions', 'server_clients_text', 'last_synced_at'] as $key) {
            $this->assertArrayHasKey($key, $sync);
        }
        $this->assertSame('https://sync.example.com', $sync['server_url']);
        $this->assertSame('clinic-kabul-01', $sync['client_id']);
        $this->assertSame(7, $sync['keep_versions']);
        $this->assertStringContainsString('clinic-herat-02:other-secret', $sync['server_clients_text']);

        // Validation guards the role and keep_versions.
        $this->actingAs($admin)->post('/settings/sync', [
            'role' => 'invalid-role', 'keep_versions' => 0,
        ])->assertSessionHasErrors(['role', 'keep_versions']);
    }

    // ── Sync: token middleware ─────────────────────────────────

    public function test_verify_sync_token_rejects_bad_token_and_stamps_client_id(): void
    {
        config(['sync.server.clients' => ['clinic-a' => 'good-secret']]);

        $middleware = new VerifySyncToken;

        // Bad token → 401, request never reaches the handler.
        $bad = Request::create('/sync/v1/latest', 'GET');
        $bad->headers->set('Authorization', 'Bearer wrong-secret');
        $response = $middleware->handle($bad, fn () => response()->json(['reached' => true]));
        $this->assertSame(401, $response->getStatusCode());

        // Missing token → 401.
        $none = Request::create('/sync/v1/latest', 'GET');
        $response = $middleware->handle($none, fn () => response()->json(['reached' => true]));
        $this->assertSame(401, $response->getStatusCode());

        // Good token → passes and the resolved client id is stamped on the request.
        $good = Request::create('/sync/v1/latest', 'GET');
        $good->headers->set('Authorization', 'Bearer good-secret');
        $response = $middleware->handle($good, fn ($req) => response()->json(['client' => $req->attributes->get('sync_client_id')]));
        $this->assertSame(200, $response->getStatusCode());
        $this->assertSame('clinic-a', $response->getData(true)['client']);
    }

    public function test_sync_config_overlay_applies_saved_values(): void
    {
        $config = new SyncConfig(storage_path('app/sync-config.json'));
        $config->save([
            'role' => 'server',
            'keep_versions' => 3,
            'server_clients' => ['clinic-x' => 'tok'],
        ]);
        $config->applyToConfig();

        $this->assertSame('server', config('sync.role'));
        $this->assertSame(3, config('sync.server.keep_versions'));
        $this->assertSame(['clinic-x' => 'tok'], config('sync.server.clients'));
    }

    // ── Permission gating ──────────────────────────────────────

    public function test_permissions_block_unauthorized_users(): void
    {
        $this->seed();
        $user = User::factory()->create(); // no roles/permissions

        $this->actingAs($user)->get('/settings/backup')->assertForbidden();
        $this->actingAs($user)->get('/settings/backup/database')->assertForbidden();
        $this->actingAs($user)->get('/settings/backup/files')->assertForbidden();
        $this->actingAs($user)->get('/settings/sync')->assertForbidden();
        $this->actingAs($user)->post('/settings/sync', [])->assertForbidden();
        $this->actingAs($user)->post('/settings/sync/run')->assertForbidden();
    }
}
