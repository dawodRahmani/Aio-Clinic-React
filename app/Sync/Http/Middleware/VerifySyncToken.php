<?php

namespace App\Sync\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

/**
 * Authenticates a sync request by matching its bearer token against the
 * configured client list, and stamps the resolved client id on the request so
 * each clinic only ever touches its own store.
 */
class VerifySyncToken
{
    public function handle(Request $request, Closure $next)
    {
        $token = $request->bearerToken() ?: $request->header('X-Sync-Token');

        $clientId = null;
        foreach ((array) config('sync.server.clients', []) as $id => $secret) {
            if (is_string($secret) && $secret !== '' && is_string($token) && hash_equals($secret, $token)) {
                $clientId = $id;
                break;
            }
        }

        if ($clientId === null) {
            return response()->json(['error' => 'Unauthorized sync client.'], 401);
        }

        $request->attributes->set('sync_client_id', $clientId);

        return $next($request);
    }
}
