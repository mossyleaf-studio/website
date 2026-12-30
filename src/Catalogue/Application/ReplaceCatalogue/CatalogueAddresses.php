<?php

declare(strict_types=1);

namespace App\Catalogue\Application\ReplaceCatalogue;

use App\Catalogue\Domain\Category;
use App\Catalogue\Domain\Collection;
use App\Catalogue\Domain\Product;
use Symfony\Component\String\Slugger\SluggerInterface;

final readonly class CatalogueAddresses
{
    private const string SLUG_LOCALE = 'fr';
    private const string SLUG_FALLBACK = 'product';
    private const int SLUG_SUFFIX_ROOM = 8;

    public function __construct(private SluggerInterface $slugger)
    {
    }

    /**
     * @param array<Category|Collection> $rows
     */
    public function forShelf(string $name, array $rows): string
    {
        $slug = $this->slugger->slug($name, '-', self::SLUG_LOCALE)->lower()->toString();

        return array_any($rows, static fn (Category|Collection $row): bool => $row->slug() === $slug) ? '' : $slug;
    }

    /**
     * @param array<string, true> $taken
     */
    public function forProduct(string $displayName, array &$taken): string
    {
        $base = $this->slugger->slug($displayName, '-', self::SLUG_LOCALE)->lower()->truncate(Product::MAX_SLUG - self::SLUG_SUFFIX_ROOM)->trim('-')->toString();
        $base = '' === $base ? self::SLUG_FALLBACK : $base;

        $slug = $base;
        for ($number = 2; isset($taken[$slug]); ++$number) {
            $slug = $base.'-'.$number;
        }
        $taken[$slug] = true;

        return $slug;
    }
}
