<?php

declare(strict_types=1);

namespace App\Storefront\Application;

use App\Content\Domain\Artwork;
use App\Shared\Application\Media\ImageStorage;

final readonly class ArtworkView
{
    private function __construct(
        public string $id,
        public string $url,
        public string $alt,
        public int $width,
        public int $height,
        public bool $featured,
    ) {
    }

    public static function of(Artwork $artwork): self
    {
        return new self((string) $artwork->id(), ImageStorage::URL_PREFIX.$artwork->file(), $artwork->alt(), $artwork->width(), $artwork->height(), $artwork->isFeatured());
    }

    /**
     * @param list<Artwork> $artworks
     *
     * @return list<self>
     */
    public static function list(array $artworks): array
    {
        return array_map(self::of(...), $artworks);
    }
}
