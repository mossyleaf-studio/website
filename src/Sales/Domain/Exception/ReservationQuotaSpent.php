<?php

declare(strict_types=1);

namespace App\Sales\Domain\Exception;

use App\Shared\Domain\Exception\DomainException;

final class ReservationQuotaSpent extends DomainException
{
    public function __construct(public readonly int $retryAfter)
    {
        parent::__construct('sales.reservation_quota_spent');
    }
}
