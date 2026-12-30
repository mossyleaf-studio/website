<?php

declare(strict_types=1);

namespace App\Content\Application\EditAbout;

final readonly class EditAbout
{
    public function __construct(
        public string $title,
        public string $text,
        public ?string $titleFr = null,
        public ?string $textFr = null,
    ) {
    }
}
