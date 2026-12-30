<?php

declare(strict_types=1);

namespace App\Sales\Domain\Exception;

use App\Shared\Domain\Exception\DomainException;

final class CheckoutStillOpen extends DomainException
{
    public function __construct(string $reference)
    {
        parent::__construct('sales.checkout_still_open', ['reference' => $reference]);
    }
}
