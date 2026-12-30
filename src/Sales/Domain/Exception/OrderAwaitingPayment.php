<?php

declare(strict_types=1);

namespace App\Sales\Domain\Exception;

use App\Shared\Domain\Exception\DomainException;

final class OrderAwaitingPayment extends DomainException
{
    public function __construct()
    {
        parent::__construct('sales.order_awaiting_payment');
    }
}
