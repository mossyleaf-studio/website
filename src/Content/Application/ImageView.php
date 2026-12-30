<?php

declare(strict_types=1);

namespace App\Content\Application;

use App\Content\Domain\Logo;
use App\Shared\Application\Media\ImageStorage;

final readonly class ImageView
{
    public function __construct(
        public string $url,
        public int $width,
        public int $height,
    ) {
    }

    public static function ofLogo(?Logo $logo): ?self
    {
        return null === $logo ? null : new self(ImageStorage::URL_PREFIX.$logo->file, $logo->width, $logo->height);
    }
}
