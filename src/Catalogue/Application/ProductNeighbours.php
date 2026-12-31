<?php

declare(strict_types=1);

namespace App\Catalogue\Application;

final readonly class ProductNeighbours
{
    private const int RELATED = 5;

    /**
     * @param list<ShopProductView> $formats
     * @param list<ShopProductView> $related
     */
    private function __construct(
        public array $formats,
        public array $related,
    ) {
    }

    /** @param list<ShopProductView> $shop */
    public static function of(ShopProductView $product, array $shop): self
    {
        $related = array_filter($shop, static fn (ShopProductView $other): bool => $other->category->key === $product->category->key && $other->id !== $product->id);

        return new self(self::formats($product, $shop), \array_slice($related, 0, self::RELATED));
    }

    /**
     * @param list<ShopProductView> $shop
     *
     * @return list<ShopProductView>
     */
    private static function formats(ShopProductView $product, array $shop): array
    {
        $collection = $product->collection?->key;
        if (null === $collection) {
            return [];
        }
        $name = mb_strtolower($product->name);
        $drawing = array_filter($shop, static fn (ShopProductView $other): bool => $other->collection?->key === $collection && mb_strtolower($other->name) === $name);
        usort($drawing, static fn (ShopProductView $a, ShopProductView $b): int => [$a->id !== $product->id, $a->soldOut] <=> [$b->id !== $product->id, $b->soldOut]);

        $formats = [];
        foreach ($drawing as $other) {
            $formats[$other->category->key] ??= $other;
        }
        if (\count($formats) < 2) {
            return [];
        }

        return array_map(static fn (ShopCategoryView $category): ShopProductView => $formats[$category->key], ShopCategoryView::shownIn($drawing));
    }
}
