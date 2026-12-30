<?php

declare(strict_types=1);

namespace App\Shared\Application\Media;

interface ImageResizer
{
    public const int MAX_SIDE = 1600;

    public function resize(string $path, int $maxSide = self::MAX_SIDE): ResizedImage;
}
