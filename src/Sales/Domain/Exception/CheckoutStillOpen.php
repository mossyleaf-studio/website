<?php

declare(strict_types=1);

namespace App\Sales\Domain\Exception;

final class CheckoutStillOpen extends SalesRefusal
{
    public function __construct(string $reference)
    {
        parent::__construct('sales.checkout_still_open', ['reference' => $reference]);
    }
}
