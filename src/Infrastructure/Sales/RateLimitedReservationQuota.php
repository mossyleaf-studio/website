<?php

declare(strict_types=1);

namespace App\Infrastructure\Sales;

use App\Application\Sales\ReservationQuota;
use App\Domain\Sales\Exception\ReservationQuotaSpent;
use Symfony\Component\DependencyInjection\Attribute\Target;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;

final readonly class RateLimitedReservationQuota implements ReservationQuota
{
    public function __construct(
        #[Target('reserved_units')]
        private RateLimiterFactoryInterface $limiter,
    ) {
    }

    public function spend(string $client, int $units): void
    {
        $limit = $this->limiter->create($client)->consume($units);
        if (!$limit->isAccepted()) {
            throw new ReservationQuotaSpent($limit->getRetryAfter()->getTimestamp() - time());
        }
    }
}
