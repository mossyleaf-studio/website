<?php

declare(strict_types=1);

namespace App\Domain\Sales\Exception;

use App\Domain\Shared\Exception\DomainException;

final class ReservationQuotaSpent extends DomainException
{
    public function __construct(public readonly int $retryAfter)
    {
        parent::__construct('sales.reservation_quota_spent');
    }
}
