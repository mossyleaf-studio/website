<?php

declare(strict_types=1);

namespace App\Catalogue\Domain\Exception;

final class NegativeAmount extends CatalogueRefusal
{
    public function __construct(string $field)
    {
        parent::__construct('catalogue.negative_amount', ['field' => $field]);
    }
}
