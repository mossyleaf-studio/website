<?php

declare(strict_types=1);

namespace App\Tests\Support;

use Symfony\Component\Filesystem\Filesystem;

final class SharedFiles
{
    public static function clear(): void
    {
        $directory = $_SERVER['APP_SHARE_DIR'] ?? null;
        if (!\is_string($directory) || !str_starts_with($directory, 'var/share/test')) {
            throw new \LogicException('The tests must keep their files under var/share/test.');
        }

        new Filesystem()->remove(\dirname(__DIR__, 2).'/'.$directory);
    }
}
