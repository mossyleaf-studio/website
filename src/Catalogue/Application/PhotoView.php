<?php

declare(strict_types=1);

namespace App\Catalogue\Application;

use App\Catalogue\Domain\ProductPhoto;
use App\Shared\Application\Media\ImageStorage;

final readonly class PhotoView
{
    private function __construct(
        public string $id,
        public string $url,
        public int $width,
        public int $height,
        public string $thumbUrl,
        public int $thumbWidth,
        public int $thumbHeight,
    ) {
    }

    public static function of(ProductPhoto $photo): self
    {
        return new self((string) $photo->id(), ImageStorage::URL_PREFIX.$photo->file(), $photo->width(), $photo->height(), ImageStorage::URL_PREFIX.$photo->thumbFile(), $photo->thumbWidth(), $photo->thumbHeight());
    }
}
