<?php

declare(strict_types=1);

namespace App\Catalogue\Domain\Exception;

use App\Shared\Domain\Exception\DomainException;

final class CatalogueTooLarge extends DomainException
{
    public function __construct(string $subject, int $max)
    {
        parent::__construct('catalogue.too_large', ['subject' => $subject, 'max' => $max]);
    }
}
