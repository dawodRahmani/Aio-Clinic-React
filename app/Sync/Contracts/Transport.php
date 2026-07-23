<?php

namespace App\Sync\Contracts;

/**
 * Abstraction over "how objects get to the destination". The default is HTTP
 * (HttpTransport), but swapping in S3 / Google Drive later means writing one
 * class — nothing else in the module changes.
 */
interface Transport
{
    /** Return the subset of $hashes the destination does NOT already have. */
    public function have(array $hashes): array;

    /** Upload one object (file contents) identified by its sha1 hash. */
    public function putObject(string $hash, string $sourcePath): void;

    /** Finalize a version from already-uploaded objects. */
    public function commit(array $manifest): void;

    /** Fetch the latest version manifest, or null if none exists yet. */
    public function latest(): ?array;

    /** Download one object by hash to $destPath. */
    public function getObject(string $hash, string $destPath): void;
}
