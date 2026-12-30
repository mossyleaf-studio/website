<?php

declare(strict_types=1);

namespace App\Catalogue\Domain\Exception;

use App\Shared\Domain\Exception\DomainException;

final class ProductRetired extends DomainException
{
    public function __construct(string $reference)
    {
        parent::__construct('catalogue.product_retired', ['reference' => $reference]);
    }
}
