<?php

declare(strict_types=1);

namespace App\Content\Application\ChooseFont;

use App\Content\Domain\FontRole;

final readonly class ChooseFont
{
    public function __construct(
        public FontRole $role,
        public string $family,
    ) {
    }
}
