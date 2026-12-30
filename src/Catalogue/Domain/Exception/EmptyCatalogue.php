<?php

declare(strict_types=1);

namespace App\Catalogue\Domain\Exception;

final class EmptyCatalogue extends CatalogueRefusal
{
    public function __construct()
    {
        parent::__construct('catalogue.empty');
    }
}
