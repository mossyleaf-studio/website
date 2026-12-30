<?php

declare(strict_types=1);

namespace App\Content\Application\CreateLink;

use App\Content\Domain\TapeTone;

final readonly class CreateLink
{
    public function __construct(
        public string $title,
        public string $description,
        public string $url,
        public TapeTone $tape,
        public ?string $titleFr = null,
        public ?string $descriptionFr = null,
    ) {
    }
}
