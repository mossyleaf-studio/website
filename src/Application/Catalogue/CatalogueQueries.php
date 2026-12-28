<?php

declare(strict_types=1);

namespace App\Application\Catalogue;

use App\Domain\Catalogue\CategoryRepository;
use App\Domain\Catalogue\CollectionRepository;
use App\Domain\Catalogue\Product;
use App\Domain\Catalogue\ProductRepository;

final readonly class CatalogueQueries
{
    private const int RELATED = 5;

    public function __construct(
        private ProductRepository $products,
        private CategoryRepository $categories,
        private HeldUnits $heldUnits,
        private CollectionRepository $collections,
    ) {
    }

    /** @return list<ProductView> */
    public function products(): array
    {
        return ProductView::list($this->products->all());
    }

    /** @return list<CategoryView> */
    public function categories(): array
    {
        return CategoryView::list($this->categories->all());
    }

    /** @return list<CollectionView> */
    public function collections(): array
    {
        return CollectionView::list($this->collections->all(), $this->collections->productsOnSale());
    }

    /** @return list<ShopProductView> */
    public function shop(bool $preview): array
    {
        return $this->shopViews($this->products->forSale($preview), $preview, $this->heldUnits->byOthers(null));
    }

    /**
     * @param list<string> $skus
     *
     * @return list<ShopProductView>
     */
    public function cartProducts(array $skus, bool $preview, ?string $cart, bool $ownOrdersHold): array
    {
        return $this->shopViews($this->products->forSaleWithSkus($preview, $skus), $preview, $this->held($cart, $ownOrdersHold));
    }

    /** @return list<ShopCategoryView> */
    public function shopCategories(bool $preview): array
    {
        return ShopCategoryView::ordered(array_map(ShopCategoryView::of(...), $this->categories->forSale($preview)));
    }

    /** @return list<ShopCollectionView> */
    public function shopCollections(bool $preview): array
    {
        return ShopCollectionView::ordered(array_map(ShopCollectionView::of(...), $this->collections->forSale($preview)));
    }

    public function shopProduct(string $slug, bool $preview): ?ShopProductView
    {
        $product = $this->products->withSlug($slug);

        return null !== $product && self::shows($product, $preview) ? $this->shopView($product, $preview, $this->held(null, false)) : null;
    }

    /** @return list<ShopProductView> */
    public function related(ShopProductView $product, bool $preview): array
    {
        return \array_slice(array_values(array_filter(
            $this->shop($preview),
            static fn (ShopProductView $other): bool => $other->category->key === $product->category->key && $other->id !== $product->id,
        )), 0, self::RELATED);
    }

    private static function shows(Product $product, bool $preview): bool
    {
        return !$product->isRetired() && $product->isOnSale() && ($preview || $product->isVisible());
    }

    /**
     * @param list<Product>      $products
     * @param array<string, int> $held
     *
     * @return list<ShopProductView>
     */
    private function shopViews(array $products, bool $preview, array $held): array
    {
        return array_map(fn (Product $product): ShopProductView => $this->shopView($product, $preview, $held), $products);
    }

    /**
     * @param array<string, int> $held
     */
    private function shopView(Product $product, bool $preview, array $held): ShopProductView
    {
        $collection = $product->collection();
        $seen = null !== $collection && ($preview || $collection->isShown());

        return ShopProductView::of($product, ShopCategoryView::of($product->category()), $seen ? ShopCollectionView::of($collection) : null, $held);
    }

    /** @return array<string, int> */
    private function held(?string $cart, bool $ownOrdersHold): array
    {
        $held = $this->heldUnits->byOthers($cart);
        if ($ownOrdersHold && null !== $cart) {
            foreach ($this->heldUnits->byOrdersOf($cart) as $sku => $units) {
                $held[$sku] = ($held[$sku] ?? 0) + $units;
            }
        }

        return $held;
    }
}
