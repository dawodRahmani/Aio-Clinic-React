<?php

namespace App\Sync\Http\Controllers;

use App\Sync\Services\SyncServer;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;

class SyncServerController extends Controller
{
    public function __construct(private SyncServer $server) {}

    private function clientId(Request $request): string
    {
        return (string) $request->attributes->get('sync_client_id');
    }

    public function have(Request $request)
    {
        $hashes = (array) $request->input('hashes', []);

        return response()->json([
            'missing' => $this->server->missing($this->clientId($request), $hashes),
        ]);
    }

    public function putObject(Request $request, string $hash)
    {
        $offset = (int) $request->header('X-Chunk-Offset', '0');
        $last = $request->header('X-Chunk-Last', '1') === '1';

        try {
            $this->server->receiveChunk($this->clientId($request), $hash, $request->getContent(), $offset, $last);
        } catch (\InvalidArgumentException $e) {
            return response()->json(['error' => $e->getMessage()], 422);
        } catch (\Throwable $e) {
            return response()->json(['error' => $e->getMessage()], 400);
        }

        return response()->json(['ok' => true]);
    }

    public function commit(Request $request)
    {
        try {
            $record = $this->server->commit($this->clientId($request), $request->all());
        } catch (\Throwable $e) {
            return response()->json(['error' => $e->getMessage()], 422);
        }

        return response()->json(['ok' => true, 'version' => $record['version']]);
    }

    public function latest(Request $request)
    {
        $manifest = $this->server->latest($this->clientId($request));

        if (! $manifest) {
            return response()->json(['error' => 'No version yet.'], 404);
        }

        return response()->json($manifest);
    }

    public function getObject(Request $request, string $hash)
    {
        try {
            $path = $this->server->objectFilePath($this->clientId($request), $hash);
        } catch (\Throwable) {
            return response()->json(['error' => 'Object not found.'], 404);
        }

        // BinaryFileResponse streams from disk — safe for large objects.
        return response()->download($path, $hash);
    }
}
