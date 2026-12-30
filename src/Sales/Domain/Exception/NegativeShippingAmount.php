<?php

declare(strict_types=1);

namespace App\Sales\Domain\Exception;

use App\Shared\Domain\Exception\DomainException;

final class NegativeShippingAmount extends DomainException
{
    public function __construct(string $field)
    {
        parent::__construct('sales.negative_amount', ['field' => $field]);
    }
}
