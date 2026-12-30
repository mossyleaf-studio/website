<?php

declare(strict_types=1);

namespace App\Identity\Domain\Exception;

final class AccessDenied extends InvalidUser
{
    public function __construct()
    {
        parent::__construct('identity.access_denied');
    }
}
