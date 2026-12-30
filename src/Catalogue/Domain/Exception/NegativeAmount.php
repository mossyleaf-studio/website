<?php

declare(strict_types=1);

namespace App\Catalogue\Domain\Exception;

use App\Shared\Domain\Exception\DomainException;

final class NegativeAmount extends DomainException
{
    public function __construct(string $field)
    {
        parent::__construct('catalogue.negative_amount', ['field' => $field]);
    }
}
