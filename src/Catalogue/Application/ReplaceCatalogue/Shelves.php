<?php

declare(strict_types=1);

namespace App\Catalogue\Application\ReplaceCatalogue;

use App\Catalogue\Domain\Category;
use App\Catalogue\Domain\Collection;

final class Shelves
{
    /**
     * @param list<Category>            $categories
     * @param array<string, Collection> $collections
     */
    public function __construct(
        public array $categories,
        public array $collections,
        public int $nextCollection,
    ) {
    }
}
