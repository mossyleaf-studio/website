<?php

declare(strict_types=1);

namespace App\Sales\Domain\Exception;

final class RegionRequired extends SalesRefusal
{
    public function __construct()
    {
        parent::__construct('sales.region_required');
    }
}
