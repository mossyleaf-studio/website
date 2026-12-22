<?php

declare(strict_types=1);

namespace App\Application\Sales;

interface ReservationQuota
{
    public function spend(string $client, int $units): void;
}
