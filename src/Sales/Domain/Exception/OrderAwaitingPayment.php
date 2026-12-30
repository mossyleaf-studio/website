<?php

declare(strict_types=1);

namespace App\Sales\Domain\Exception;

use App\Shared\Domain\Exception\Conflict;

final class OrderAwaitingPayment extends SalesRefusal implements Conflict
{
    public function __construct()
    {
        parent::__construct('sales.order_awaiting_payment');
    }
}
