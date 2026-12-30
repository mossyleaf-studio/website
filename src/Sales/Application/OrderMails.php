<?php

declare(strict_types=1);

namespace App\Sales\Application;

use App\Sales\Domain\Order;

interface OrderMails
{
    public function confirm(Order $order): void;

    public function notify(Order $order): void;

    public function shipped(Order $order): void;
}
