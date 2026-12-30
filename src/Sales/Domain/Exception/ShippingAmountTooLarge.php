<?php

declare(strict_types=1);

namespace App\Sales\Domain\Exception;

use App\Sales\Domain\ShippingZone;

final class ShippingAmountTooLarge extends SalesRefusal
{
    public function __construct(string $field)
    {
        parent::__construct('sales.amount_too_large', ['field' => $field, 'max' => intdiv(ShippingZone::MAX_AMOUNT, 100)]);
    }
}
