<?php

declare(strict_types=1);

namespace App\Content\Domain\Exception;

use App\Shared\Domain\Exception\DomainException;

final class UnsupportedImage extends DomainException
{
    public function __construct()
    {
        parent::__construct('content.unsupported_image');
    }
}
