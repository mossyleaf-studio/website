<?php

declare(strict_types=1);

namespace App\Content\Domain\Exception;

final class FontsUnreachable extends ContentRefusal
{
    public function __construct()
    {
        parent::__construct('content.fonts_unreachable');
    }
}
