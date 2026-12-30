<?php

declare(strict_types=1);

namespace App\Convention\Domain\Exception;

final class ConventionFromMossytrunk extends ConventionRefusal
{
    public function __construct()
    {
        parent::__construct('content.convention_from_mossytrunk');
    }
}
