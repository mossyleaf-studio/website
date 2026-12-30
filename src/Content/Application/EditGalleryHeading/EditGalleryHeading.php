<?php

declare(strict_types=1);

namespace App\Content\Application\EditGalleryHeading;

final readonly class EditGalleryHeading
{
    public function __construct(
        public string $title,
        public ?string $titleFr = null,
    ) {
    }
}
