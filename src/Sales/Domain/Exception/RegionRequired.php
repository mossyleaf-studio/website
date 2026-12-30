<?php

declare(strict_types=1);

namespace App\Sales\Domain\Exception;

use App\Shared\Domain\Exception\DomainException;

final class RegionRequired extends DomainException
{
    public function __construct()
    {
        parent::__construct('sales.region_required');
    }
}
