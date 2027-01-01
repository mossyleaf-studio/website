<?php

declare(strict_types=1);

namespace App\Catalogue\Application;

use App\Catalogue\Domain\Product;
use App\Catalogue\Domain\ProductVariant;
use App\Shared\Application\LocalizedText;
use App\Shared\Domain\Locale;
use Symfony\Component\Uid\Ulid;

final readonly class ShopProductView
{
    /**
     * @param list<PhotoView>       $photos
     * @param list<ShopVariantView> $variants
     */
    private function __construct(
        public string $id,
        public Ulid $sourceId,
        public string $slug,
        public string $name,
        public string $displayName,
        public LocalizedText $title,
        public LocalizedText $description,
        public LocalizedText $facts,
        public int $price,
        public bool $priceVaries,
        public ShopCategoryView $category,
        public ?ShopCollectionView $collection,
        public array $photos,
        public array $variants,
        public bool $hidden,
        public bool $soldOut,
        public bool $picked,
    ) {
    }

    /** @param array<string, int> $held */
    public static function of(Product $product, ShopCategoryView $category, ?ShopCollectionView $collection, array $held): self
    {
        $several = \count($product->variants()) > 1;
        $sold = array_values(array_filter($product->variants(), static fn (ProductVariant $variant): bool => $variant->price() > 0));
        $keepsParts = 1 === \count($sold) || self::splitsInTwo($sold);
        $variants = array_map(static fn (ProductVariant $variant): ShopVariantView => ShopVariantView::of($variant, $several, $held[$variant->sku()] ?? 0, $keepsParts), $sold);
        $prices = array_map(static fn (ShopVariantView $variant): int => $variant->price, $variants);

        return new self(
            (string) $product->id(),
            $product->sourceId(),
            $product->slug(),
            $product->name(),
            $product->displayName(),
            new LocalizedText(self::titleIn($product, Locale::En), self::titleIn($product, Locale::Fr)),
            new LocalizedText($product->description()->in(Locale::En), $product->description()->in(Locale::Fr)),
            new LocalizedText($product->facts()->in(Locale::En), $product->facts()->in(Locale::Fr)),
            [] === $prices ? $product->price() : min($prices),
            \count(array_unique($prices)) > 1,
            $category,
            $collection,
            array_map(PhotoView::of(...), $product->photos()),
            $variants,
            !$product->isVisible(),
            null === array_find($variants, static fn (ShopVariantView $variant): bool => !$variant->soldOut),
            $product->isPicked(),
        );
    }

    /** @param list<ProductVariant> $variants */
    private static function splitsInTwo(array $variants): bool
    {
        $combinations = [];
        foreach ($variants as $variant) {
            if (null === $variant->format() || null === $variant->option()) {
                return false;
            }
            $combinations[json_encode([$variant->format(), $variant->option()], \JSON_THROW_ON_ERROR)] = true;
        }

        return \count($combinations) === \count($variants);
    }

    private static function titleIn(Product $product, Locale $locale): string
    {
        $title = $product->title()->in($locale);

        return '' === $title ? $product->displayName() : $title;
    }
}
