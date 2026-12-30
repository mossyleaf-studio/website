<?php

declare(strict_types=1);

namespace App\Sales\Application\ConfirmPayment;

final readonly class ConfirmPayment
{
    public function __construct(public string $paymentId)
    {
    }
}
