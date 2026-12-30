<?php

declare(strict_types=1);

namespace App\Convention\Presentation\Web\Shop;

use App\Content\Application\LocalizedText;
use App\Convention\Application\ConventionView;
use App\Shared\Application\Markdown;
use App\Shared\Domain\Locale;

final readonly class LocalizedConvention
{
    /** @param list<array<string, mixed>> $note */
    private function __construct(
        public string $id,
        public string $name,
        public string $place,
        public string $startsOn,
        public string $endsOn,
        public ?string $url,
        public array $note,
    ) {
    }

    public static function of(ConventionView $convention, Locale $locale, Markdown $markdown): self
    {
        return new self($convention->id, $convention->name, $convention->place, $convention->startsOn, $convention->endsOn, $convention->url, $markdown->parse(LocalizedText::of($convention->note, $convention->noteFr)->in($locale)));
    }

    /**
     * @param list<ConventionView> $conventions
     *
     * @return list<self>
     */
    public static function list(array $conventions, Locale $locale, Markdown $markdown): array
    {
        return array_map(static fn (ConventionView $convention): self => self::of($convention, $locale, $markdown), $conventions);
    }
}
