<?php

declare(strict_types=1);

namespace App\Storefront\Application;

use App\Content\Domain\Artwork;
use App\Shared\Application\LocalizedText;
use App\Shared\Application\Media\ImageStorage;

final readonly class ShopArtworkView
{
    public function __construct(
        public string $id,
        public string $url,
        public LocalizedText $alt,
        public int $width,
        public int $height,
        public bool $featured,
    ) {
    }

    public static function of(Artwork $artwork): self
    {
        return new self(
            (string) $artwork->id(),
            ImageStorage::URL_PREFIX.$artwork->file(),
            LocalizedText::of($artwork->alt(), $artwork->altFr()),
            $artwork->width(),
            $artwork->height(),
            $artwork->isFeatured(),
        );
    }
}
