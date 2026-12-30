<?php

declare(strict_types=1);

namespace App\Content\Domain\Exception;

final class UnknownFont extends ContentRefusal
{
    public function __construct(string $family)
    {
        parent::__construct('content.unknown_font', ['family' => $family]);
    }
}
