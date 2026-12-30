<?php

declare(strict_types=1);

namespace App\Sales\Domain\Exception;

use App\Shared\Domain\Exception\DomainException;

final class UnknownCountry extends DomainException
{
    public function __construct()
    {
        parent::__construct('sales.unknown_country');
    }
}
