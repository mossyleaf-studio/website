<?php

declare(strict_types=1);

namespace App\Identity\Domain\Exception;

use App\Shared\Domain\Exception\DomainException;

final class AccessDenied extends DomainException
{
    public function __construct()
    {
        parent::__construct('identity.access_denied');
    }
}
