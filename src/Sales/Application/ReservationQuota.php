<?php

declare(strict_types=1);

namespace App\Sales\Application;

interface ReservationQuota
{
    public function spend(string $client, int $units): void;
}
