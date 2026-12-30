<?php

declare(strict_types=1);

namespace App\Tests\Support;

final class PngHeader
{
    public static function declaring(int $width, int $height): string
    {
        $ihdr = 'IHDR'.pack('NNC5', $width, $height, 8, 6, 0, 0, 0);

        return "\x89PNG\r\n\x1a\n".pack('N', 13).$ihdr.pack('N', crc32($ihdr));
    }
}
