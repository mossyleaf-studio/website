<?php

declare(strict_types=1);

namespace App\Convention\Domain\Exception;

use App\Shared\Domain\Exception\DomainException;

final class ConventionFromMossytrunk extends DomainException
{
    public function __construct()
    {
        parent::__construct('content.convention_from_mossytrunk');
    }
}
