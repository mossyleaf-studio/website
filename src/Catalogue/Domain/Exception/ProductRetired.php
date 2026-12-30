<?php

declare(strict_types=1);

namespace App\Catalogue\Domain\Exception;

final class ProductRetired extends CatalogueRefusal
{
    public function __construct(string $reference)
    {
        parent::__construct('catalogue.product_retired', ['reference' => $reference]);
    }
}
