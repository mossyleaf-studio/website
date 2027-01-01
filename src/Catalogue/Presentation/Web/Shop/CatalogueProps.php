<?php

declare(strict_types=1);

namespace App\Catalogue\Presentation\Web\Shop;

use App\Catalogue\Application\PhotoView;
use App\Catalogue\Application\ShopCategoryView;
use App\Catalogue\Application\ShopCollectionView;
use App\Catalogue\Application\ShopProductView;
use App\Catalogue\Application\ShopVariantView;
use App\Shared\Domain\Locale;
use App\Storefront\Presentation\Web\Shop\ShopUrls;
use App\Storefront\Presentation\Web\Shop\SiteLabels;

final readonly class CatalogueProps
{
    public function __construct(private ShopUrls $urls, private SiteLabels $labels)
    {
    }

    /**
     * @param list<ShopProductView> $products
     *
     * @return list<array<string, mixed>>
     */
    public function cards(array $products, Locale $locale, bool $preview): array
    {
        return array_map(fn (ShopProductView $product): array => [
            'title' => $product->title->in($locale),
            'url' => $this->urls->to('shop_product', $locale, $preview, ['slug' => $product->slug]),
            'price' => $product->price,
            ...($product->priceVaries ? ['priceVaries' => true] : []),
            'image' => self::cover($product),
            'soldOut' => $product->soldOut,
            ...($preview ? ['hidden' => $product->hidden] : []),
        ], $products);
    }

    /**
     * @param list<ShopVariantView> $variants
     *
     * @return list<array{label: string, value: string}>
     */
    public function variantFacts(array $variants, Locale $locale): array
    {
        if (1 !== \count($variants)) {
            return [];
        }

        [$variant] = $variants;
        $values = array_filter(['formats' => $variant->format, 'option' => $variant->option], is_string(...))
            ?: array_filter(['option' => $variant->name === $variant->sku ? null : $variant->name], is_string(...));

        return array_map(fn (string $key, string $value): array => ['label' => $this->labels->label($locale->value, 'product.'.$key), 'value' => $value], array_keys($values), array_values($values));
    }

    /** @return array{key: string, label: string, url: string} */
    public function category(ShopCategoryView $category, Locale $locale, bool $preview): array
    {
        return ['key' => $category->key, 'label' => $category->label->in($locale), 'url' => $this->urls->to('shop_category', $locale, $preview, ['category' => $category->key])];
    }

    /** @return array<string, string|true> */
    public function collection(ShopCollectionView $collection, Locale $locale, bool $preview): array
    {
        return ['key' => $collection->key, 'label' => $collection->label->in($locale), 'url' => $this->urls->to('shop_collection', $locale, $preview, ['collection' => $collection->key]), ...self::hidden($collection, $preview)];
    }

    /** @return array{hidden?: true} */
    public static function hidden(ShopCollectionView $collection, bool $preview): array
    {
        return $preview && !$collection->shown ? ['hidden' => true] : [];
    }

    /**
     * @param list<ShopProductView> $products
     *
     * @return list<array<string, mixed>>
     */
    public function collectionTiles(array $products, Locale $locale, bool $preview): array
    {
        return array_map(function (ShopCollectionView $collection) use ($products, $locale, $preview): array {
            $listed = array_filter($products, static fn (ShopProductView $product): bool => $product->collection?->key === $collection->key);
            $pictured = array_find($listed, static fn (ShopProductView $product): bool => [] !== $product->photos);

            return [...$this->collection($collection, $locale, $preview), 'image' => null === $pictured ? null : self::cover($pictured), 'count' => \count($listed)];
        }, ShopCollectionView::shownIn($products));
    }

    /**
     * @param list<ShopProductView> $products
     *
     * @return list<array{key: string, label: string, url: string}>
     */
    public function categoryPills(array $products, Locale $locale, bool $preview): array
    {
        return array_map(fn (ShopCategoryView $category): array => $this->category($category, $locale, $preview), ShopCategoryView::shownIn($products));
    }

    /** @return array{src: string, srcset: string, width: int, height: int, alt: string}|null */
    public static function cover(ShopProductView $product): ?array
    {
        return [] === $product->photos ? null : self::image($product->photos[0], '');
    }

    /** @return array{src: string, srcset: string, width: int, height: int, alt: string} */
    public static function image(PhotoView $photo, string $alt): array
    {
        $srcset = $photo->thumbWidth < $photo->width ? \sprintf('%s %dw, %s %dw', $photo->thumbUrl, $photo->thumbWidth, $photo->url, $photo->width) : \sprintf('%s %dw', $photo->url, $photo->width);

        return ['src' => $photo->thumbUrl, 'srcset' => $srcset, 'width' => $photo->width, 'height' => $photo->height, 'alt' => $alt];
    }
}
