<?php

declare(strict_types=1);

namespace App\Content\Domain\Exception;

final class FontWithoutLatin extends ContentRefusal
{
    public function __construct(string $family)
    {
        parent::__construct('content.font_without_latin', ['family' => $family]);
    }
}
