<?php

declare(strict_types=1);

namespace App\Content\Application\EditHomeNote;

final readonly class EditHomeNote
{
    public function __construct(
        public string $title,
        public string $text,
    ) {
    }
}
