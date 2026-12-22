<?php

declare(strict_types=1);

namespace App\Application\Catalogue\ReplaceCatalogue;

use Symfony\Component\Uid\Ulid;

final readonly class PushedCategory
{
    public string $name;

    public function __construct(
        string $name,
        public ?Ulid $id = null,
    ) {
        $this->name = trim($name);
    }
}
