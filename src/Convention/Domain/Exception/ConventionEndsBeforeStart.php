<?php

declare(strict_types=1);

namespace App\Convention\Domain\Exception;

final class ConventionEndsBeforeStart extends ConventionRefusal
{
    public function __construct()
    {
        parent::__construct('content.convention_ends_before_start');
    }
}
