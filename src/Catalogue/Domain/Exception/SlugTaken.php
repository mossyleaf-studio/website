<?php

declare(strict_types=1);

namespace App\Catalogue\Domain\Exception;

final class SlugTaken extends CatalogueRefusal
{
    public function __construct(string $slug)
    {
        parent::__construct('catalogue.slug_taken', ['slug' => $slug]);
    }
}
