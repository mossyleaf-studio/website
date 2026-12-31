<?php

declare(strict_types=1);

namespace App\Catalogue\Presentation\Web\Shop;

use App\Catalogue\Application\ShopCategoryView;
use App\Catalogue\Application\ShopCollectionView;
use App\Catalogue\Application\ShopProductView;
use App\Shared\Domain\Locale;
use App\Storefront\Presentation\Web\Shop\ShopUrls;
use App\Storefront\Presentation\Web\Shop\SiteLabels;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

final readonly class CatalogueFilters
{
    public const string COLLECTION = 'collection';
    public const string CATEGORY = 'category';

    public function __construct(
        private ShopUrls $urls,
        private CatalogueProps $props,
        private SiteLabels $labels,
    ) {
    }

    /**
     * @param list<ShopProductView> $products
     *
     * @return array<string, mixed>&array{title: string}
     */
    public function view(Request $request, array $products, bool $preview, mixed $category = null, mixed $collection = null): array
    {
        $locale = ShopUrls::locale($request);
        $categories = ShopCategoryView::shownIn($products);
        $collections = ShopCollectionView::shownIn($products);
        $chosenCategory = self::chosen($categories, $category);
        $chosenCollection = self::chosen($collections, $collection);
        $names = array_map(
            static fn (ShopCategoryView|ShopCollectionView $chosen): string => $chosen->label->in($locale),
            array_values(array_filter([$chosenCategory, $chosenCollection])),
        );
        $shown = array_values(array_filter($products, static fn (ShopProductView $product): bool => (null === $chosenCategory || $product->category->key === $chosenCategory->key)
            && (null === $chosenCollection || $product->collection?->key === $chosenCollection->key)));

        return [
            'title' => [] === $names ? $this->labels->label($locale->value, 'catalogue.title') : implode(', ', $names),
            'shopUrl' => $this->urls->to('shop_listing', $locale, $preview),
            ...(null === $chosenCategory ? [] : [self::CATEGORY => ['key' => $chosenCategory->key, 'label' => $chosenCategory->label->in($locale)]]),
            ...(null === $chosenCollection ? [] : [self::COLLECTION => ['key' => $chosenCollection->key, 'label' => $chosenCollection->label->in($locale), ...CatalogueProps::hidden($chosenCollection, $preview)]]),
            ...([] === $products ? [] : ['filters' => [
                'categories' => $this->categories($categories, $chosenCategory, $chosenCollection, $locale, $preview),
                'collections' => $this->collections($collections, $chosenCategory, $chosenCollection, $locale, $preview),
            ]]),
            'products' => $this->props->cards($shown, $locale, $preview),
        ];
    }

    /**
     * @template T of ShopCategoryView|ShopCollectionView
     *
     * @param list<T> $options
     *
     * @return T|null
     */
    private static function chosen(array $options, mixed $key): ShopCategoryView|ShopCollectionView|null
    {
        if (null === $key) {
            return null;
        }

        return array_find($options, static fn (ShopCategoryView|ShopCollectionView $option): bool => $option->key === $key) ?? throw new NotFoundHttpException();
    }

    /**
     * @param list<ShopCategoryView> $options
     *
     * @return list<array<string, mixed>>
     */
    private function categories(array $options, ?ShopCategoryView $category, ?ShopCollectionView $collection, Locale $locale, bool $preview): array
    {
        $items = [['key' => null, 'label' => $this->labels->label($locale->value, 'filter.all'), 'url' => $this->url(null, $collection?->key, $locale, $preview), 'current' => null === $category]];
        foreach ($options as $option) {
            $items[] = [...$this->props->category($option, $locale, $preview), 'url' => $this->url($option->key, $collection?->key, $locale, $preview), 'current' => $option->key === $category?->key];
        }

        return $items;
    }

    /**
     * @param list<ShopCollectionView> $options
     *
     * @return list<array<string, mixed>>
     */
    private function collections(array $options, ?ShopCategoryView $category, ?ShopCollectionView $collection, Locale $locale, bool $preview): array
    {
        if ([] === $options) {
            return [];
        }

        $items = [['key' => null, 'label' => $this->labels->label($locale->value, 'catalogue.allCollections'), 'url' => $this->url($category?->key, null, $locale, $preview), 'current' => null === $collection]];
        foreach ($options as $option) {
            $items[] = [...$this->props->collection($option, $locale, $preview), 'url' => $this->url($category?->key, $option->key, $locale, $preview), 'current' => $option->key === $collection?->key];
        }

        return $items;
    }

    private function url(?string $category, ?string $collection, Locale $locale, bool $preview): string
    {
        $query = null === $collection ? [] : [self::COLLECTION => $collection];

        return match (true) {
            null !== $category => $this->urls->to('shop_category', $locale, $preview, [self::CATEGORY => $category, ...$query]),
            null !== $collection => $this->urls->to('shop_collection', $locale, $preview, $query),
            default => $this->urls->to('shop_listing', $locale, $preview),
        };
    }
}
