<?php

declare(strict_types=1);

namespace App\Catalogue\Domain\Exception;

final class InvalidSlug extends CatalogueRefusal
{
    public function __construct(int $max)
    {
        parent::__construct('catalogue.invalid_slug', ['max' => $max]);
    }
}
