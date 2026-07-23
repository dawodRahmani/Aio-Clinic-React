<?php

namespace App\Sync\Support;

use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;

/**
 * Scans the configured photo directories and builds a manifest of every file.
 * To stay fast on slow clinic machines, a file's SHA-1 is only recomputed when
 * its size or mtime changed since the last sync — otherwise the prior hash is
 * reused.
 */
class FileManifest
{
    /**
     * @param  array<string,string>  $dirs  label => absolute path
     * @param  array<string,array>  $prev  previous files map (rel => [hash,size,mtime])
     * @return array{files: array<string,array>}
     */
    public function build(array $dirs, array $prev = []): array
    {
        $files = [];

        foreach ($dirs as $label => $root) {
            if (! is_dir($root)) {
                continue;
            }

            $iterator = new RecursiveIteratorIterator(
                new RecursiveDirectoryIterator($root, RecursiveDirectoryIterator::SKIP_DOTS)
            );

            foreach ($iterator as $file) {
                if ($file->isDir()) {
                    continue;
                }

                $abs = $file->getPathname();
                $rel = $label.'/'.str_replace('\\', '/', ltrim(substr($abs, strlen($root)), '\\/'));
                $size = $file->getSize();
                $mtime = $file->getMTime();

                $hash = $prev[$rel]['hash'] ?? null;
                $unchanged = $hash
                    && ($prev[$rel]['size'] ?? null) === $size
                    && ($prev[$rel]['mtime'] ?? null) === $mtime;

                if (! $unchanged) {
                    $hash = sha1_file($abs);
                }

                $files[$rel] = [
                    'hash' => $hash,
                    'size' => $size,
                    'mtime' => $mtime,
                    'source' => $abs,
                ];
            }
        }

        return ['files' => $files];
    }
}
