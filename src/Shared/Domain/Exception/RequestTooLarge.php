<?php

declare(strict_types=1);

namespace App\Shared\Domain\Exception;

final class RequestTooLarge extends DomainException
{
    public function __construct(int $maxMegabytes)
    {
        parent::__construct('catalogue.too_large', ['subject' => 'megabytes', 'max' => $maxMegabytes]);
    }
}
