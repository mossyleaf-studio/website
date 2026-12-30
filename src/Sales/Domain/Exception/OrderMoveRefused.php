<?php

declare(strict_types=1);

namespace App\Sales\Domain\Exception;

use App\Sales\Domain\OrderStatus;
use App\Shared\Domain\Exception\DomainException;

final class OrderMoveRefused extends DomainException
{
    public function __construct(OrderStatus $from, OrderStatus $to)
    {
        parent::__construct('sales.order_move_refused', ['from' => $from->value, 'to' => $to->value]);
    }
}
