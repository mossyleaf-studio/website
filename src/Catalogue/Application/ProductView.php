<?php

declare(strict_types=1);

namespace App\Catalogue\Application;

use App\Catalogue\Domain\Collection;
use App\Catalogue\Domain\Product;

final readonly class ProductView
{
    /**
     * @param array{id: string, name: string, label: string, labelFr: string}|null $collection
     * @param list<VariantView>                                                    $variants
     * @param list<PhotoView>                                                      $photos
     */
    private function __construct(
        public string $id,
        public string $reference,
        public string $name,
        public string $displayName,
        public CategoryView $category,
        public ?array $collection,
        public int $price,
        public array $variants,
        public bool $retired,
        public string $slug,
        public string $title,
        public string $titleFr,
        public string $description,
        public string $descriptionFr,
        public string $facts,
        public string $factsFr,
        public bool $visible,
        public bool $picked,
        public int $position,
        public array $photos,
        public bool $onSale,
    ) {
    }

    public static function of(Product $product): self
    {
        return new self(
            (string) $product->id(),
            $product->reference(),
            $product->name(),
            $product->displayName(),
            CategoryView::of($product->category()),
            self::collection($product->collection()),
            $product->price(),
            array_map(VariantView::of(...), $product->variants()),
            $product->isRetired(),
            $product->slug(),
            $product->title()->en,
            $product->title()->fr,
            $product->description()->en,
            $product->description()->fr,
            $product->facts()->en,
            $product->facts()->fr,
            $product->isVisible(),
            $product->isPicked(),
            $product->position(),
            array_map(PhotoView::of(...), $product->photos()),
            $product->isOnSale(),
        );
    }

    /** @return array{id: string, name: string, label: string, labelFr: string}|null */
    private static function collection(?Collection $collection): ?array
    {
        return null === $collection ? null : ['id' => (string) $collection->id(), 'name' => $collection->name(), 'label' => $collection->label()->en, 'labelFr' => $collection->label()->fr];
    }

    /**
     * @param list<Product> $products
     *
     * @return list<self>
     */
    public static function list(array $products): array
    {
        return array_map(self::of(...), $products);
    }
}
