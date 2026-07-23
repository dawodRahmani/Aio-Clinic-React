<?php

namespace App\Sync\Transport;

use App\Sync\Contracts\Transport;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;

/**
 * Talks to the server-role deployment over plain HTTPS. Objects are uploaded in
 * chunks so no single request exceeds shared-hosting body/time limits.
 */
class HttpTransport implements Transport
{
    public function __construct(
        private string $baseUrl,
        private string $token,
        private int $chunkBytes = 4194304,
        private int $timeout = 60,
    ) {}

    private function client(): PendingRequest
    {
        return Http::baseUrl($this->baseUrl)
            ->withToken($this->token)
            ->timeout($this->timeout)
            ->acceptJson();
    }

    public function have(array $hashes): array
    {
        if ($this->baseUrl === '') {
            throw new \RuntimeException('SYNC_SERVER_URL is not configured.');
        }

        return $this->client()
            ->post('/sync/v1/have', ['hashes' => array_values($hashes)])
            ->throw()
            ->json('missing', []);
    }

    public function putObject(string $hash, string $sourcePath): void
    {
        $handle = fopen($sourcePath, 'rb');
        if ($handle === false) {
            throw new \RuntimeException("Cannot read object source: $sourcePath");
        }

        try {
            $offset = 0;

            // Zero-byte files still need one (final) request to be created.
            do {
                $chunk = fread($handle, $this->chunkBytes);
                if ($chunk === false) {
                    throw new \RuntimeException("Read failed on $sourcePath");
                }
                $last = feof($handle);

                Http::baseUrl($this->baseUrl)
                    ->withToken($this->token)
                    ->timeout($this->timeout)
                    ->withHeaders([
                        'X-Chunk-Offset' => (string) $offset,
                        'X-Chunk-Last' => $last ? '1' : '0',
                    ])
                    ->withBody($chunk, 'application/octet-stream')
                    ->post("/sync/v1/object/{$hash}")
                    ->throw();

                $offset += strlen($chunk);
            } while (! feof($handle));
        } finally {
            fclose($handle);
        }
    }

    public function commit(array $manifest): void
    {
        $this->client()->post('/sync/v1/commit', $manifest)->throw();
    }

    public function latest(): ?array
    {
        $response = $this->client()->get('/sync/v1/latest');

        if ($response->status() === 404) {
            return null;
        }

        return $response->throw()->json();
    }

    public function getObject(string $hash, string $destPath): void
    {
        File::ensureDirectoryExists(dirname($destPath));

        // Stream straight to disk so large objects never sit in memory.
        Http::baseUrl($this->baseUrl)
            ->withToken($this->token)
            ->timeout($this->timeout)
            ->sink($destPath)
            ->get("/sync/v1/object/{$hash}")
            ->throw();
    }
}
