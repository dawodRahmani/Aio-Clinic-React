<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Sync\Services\SyncClient;
use App\Sync\Support\SyncConfig;
use App\Sync\Support\SyncState;
use App\Sync\Transport\HttpTransport;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * DCMIS Sync settings tab (app/Sync/Livewire/SyncSettings + SyncPanel), ported
 * to Inertia. Settings persist to storage/app/sync-config.json via SyncConfig
 * — never to .env — and are overlaid onto the live "sync" config at provider
 * boot, so a change takes effect on the next request.
 */
class SyncController extends Controller
{
    /** Settings → Sync page props. */
    public function edit(): Response
    {
        $lines = [];
        foreach ((array) config('sync.server.clients', []) as $id => $secret) {
            $lines[] = $id.':'.$secret;
        }

        return Inertia::render('settings/sync', [
            'sync' => [
                'role' => (string) config('sync.role', 'client'),
                'server_url' => (string) config('sync.client.server_url', ''),
                'client_id' => (string) config('sync.client.client_id', ''),
                'token' => (string) config('sync.client.token', ''),
                'keep_versions' => (int) config('sync.server.keep_versions', 10),
                'server_clients_text' => implode("\n", $lines),
                'last_synced_at' => SyncState::default()->load()['last_synced_at'] ?? null,
            ],
        ]);
    }

    /** DCMIS SyncSettings::save(). */
    public function update(Request $request, SyncConfig $config): RedirectResponse
    {
        $data = $request->validate([
            'role' => 'required|in:client,server,both',
            'server_url' => 'nullable|url',
            'client_id' => 'nullable|string|max:100',
            'token' => 'nullable|string|max:255',
            'keep_versions' => 'required|integer|min:1|max:100',
            'server_clients_text' => 'nullable|string',
        ]);

        $config->save([
            'role' => $data['role'],
            'server_url' => rtrim((string) ($data['server_url'] ?? ''), '/'),
            'client_id' => (string) ($data['client_id'] ?? ''),
            'token' => (string) ($data['token'] ?? ''),
            'keep_versions' => (int) $data['keep_versions'],
            'server_clients' => $this->parseClients((string) ($data['server_clients_text'] ?? '')),
        ]);
        $config->applyToConfig();

        return back()->with('success', 'Sync settings saved.');
    }

    /** DCMIS SyncSettings::testConnection() — reach the server with the saved (or supplied) credentials. */
    public function testConnection(Request $request): RedirectResponse
    {
        $serverUrl = rtrim((string) $request->input('server_url', config('sync.client.server_url', '')), '/');
        $token = (string) $request->input('token', config('sync.client.token', ''));

        try {
            $transport = new HttpTransport(
                baseUrl: $serverUrl,
                token: $token,
                timeout: 15,
            );
            // A null result (no version yet) still proves we reached the server
            // and the token was accepted; auth/connection failures throw.
            $transport->latest();

            return back()->with('syncTest', ['ok' => true]);
        } catch (\Throwable $e) {
            return back()->with('syncTest', ['ok' => false, 'error' => $e->getMessage()]);
        }
    }

    /** DCMIS SyncSettings::syncNow() / SyncPanel::sync(). */
    public function syncNow(SyncClient $client): RedirectResponse
    {
        $result = $client->push();

        if ($result['ok'] ?? false) {
            return back()
                ->with('success', "Synced version {$result['version']} — uploaded {$result['uploaded_objects']} object(s).")
                ->with('syncResult', $result);
        }

        return back()
            ->with('syncResult', $result)
            ->withErrors(['sync' => 'Sync failed: '.($result['error'] ?? 'unknown error')]);
    }

    /** "id:secret" per line → map (DCMIS SyncSettings::parseClients). */
    private function parseClients(string $text): array
    {
        $map = [];
        foreach (preg_split('/\r\n|\r|\n/', $text) as $line) {
            $line = trim($line);
            if ($line === '') {
                continue;
            }
            [$id, $secret] = array_pad(explode(':', $line, 2), 2, null);
            if ($id && $secret) {
                $map[trim($id)] = trim($secret);
            }
        }

        return $map;
    }
}
