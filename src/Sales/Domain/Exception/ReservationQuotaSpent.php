<?php

declare(strict_types=1);

namespace App\Sales\Domain\Exception;

final class ReservationQuotaSpent extends SalesRefusal
{
    public function __construct(public readonly int $retryAfter)
    {
        parent::__construct('sales.reservation_quota_spent');
    }
}
