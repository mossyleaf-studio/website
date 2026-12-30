<?php

declare(strict_types=1);

namespace App\Sales\Domain\Exception;

final class NegativeShippingAmount extends SalesRefusal
{
    public function __construct(string $field)
    {
        parent::__construct('sales.negative_amount', ['field' => $field]);
    }
}
