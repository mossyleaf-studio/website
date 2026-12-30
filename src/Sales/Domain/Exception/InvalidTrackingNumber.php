<?php

declare(strict_types=1);

namespace App\Sales\Domain\Exception;

final class InvalidTrackingNumber extends SalesRefusal
{
    public function __construct()
    {
        parent::__construct('sales.invalid_tracking_number');
    }
}
