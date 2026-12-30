<?php

declare(strict_types=1);

namespace App\Content\Application;

use App\Shared\Domain\Locale;
use App\Shared\Domain\Translation;

final readonly class LocalizedText
{
    public function __construct(
        public string $en = '',
        public string $fr = '',
    ) {
    }

    public static function of(string $en, string $fr): self
    {
        $text = Translation::of($en, $fr);

        return new self($text->in(Locale::En), $text->in(Locale::Fr));
    }

    public function in(Locale $locale): string
    {
        return Locale::Fr === $locale ? $this->fr : $this->en;
    }
}
