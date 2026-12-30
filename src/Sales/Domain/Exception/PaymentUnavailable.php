<?php

declare(strict_types=1);

namespace App\Sales\Domain\Exception;

use App\Shared\Domain\Exception\Unavailable;

final class PaymentUnavailable extends SalesRefusal implements Unavailable
{
    public function __construct()
    {
        parent::__construct('sales.payment_unavailable');
    }
}
