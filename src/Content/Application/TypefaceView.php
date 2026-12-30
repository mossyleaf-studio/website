<?php

declare(strict_types=1);

namespace App\Content\Application;

use App\Content\Domain\Typeface;
use App\Shared\Application\Media\FontStorage;

final readonly class TypefaceView
{
    public function __construct(
        public string $family,
        public int $weight,
        public string $stylesheet,
    ) {
    }

    public static function of(?Typeface $typeface): ?self
    {
        return null === $typeface ? null : new self($typeface->family, $typeface->weight, FontStorage::URL_PREFIX.$typeface->file);
    }
}
