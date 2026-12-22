<?php

declare(strict_types=1);

namespace App\Domain\Sales\Exception;

use App\Domain\Shared\Exception\DomainException;

final class OrderAwaitingPayment extends DomainException
{
    public function __construct()
    {
        parent::__construct('sales.order_awaiting_payment');
    }
}
