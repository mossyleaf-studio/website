<?php

declare(strict_types=1);

namespace App\Catalogue\Application\ReplaceCatalogue;

use App\Catalogue\Domain\Category;
use App\Catalogue\Domain\CategoryRepository;
use App\Catalogue\Domain\Collection;
use App\Catalogue\Domain\CollectionRepository;
use App\Catalogue\Domain\Product;

final readonly class ProductShelving
{
    public function __construct(
        private CategoryRepository $categories,
        private CollectionRepository $collections,
        private CatalogueAddresses $addresses,
    ) {
    }

    /**
     * @param array<string, PushedProduct> $pushed
     * @param array<string, Product>       $known
     */
    public function removeOrphans(array $pushed, array $known): void
    {
        $kept = self::keptCollections($pushed, $known);
        foreach ($known as $product) {
            $collection = $product->collection();
            if (null !== $collection && !isset($kept[(string) $collection->sourceId()])) {
                $product->belongTo(null);
            }
        }
        foreach ($this->collections->all() as $collection) {
            if (!isset($kept[(string) $collection->sourceId()])) {
                $this->collections->remove($collection);
            }
        }
    }

    public function open(): Shelves
    {
        $collections = [];
        $next = 0;
        foreach ($this->collections->all() as $collection) {
            $collections[(string) $collection->sourceId()] = $collection;
            $next = max($next, $collection->position() + 1);
        }

        return new Shelves($this->categories->all(), $collections, $next);
    }

    public function category(PushedCategory $pushed, Shelves $shelves): Category
    {
        $named = static fn (Category $category): bool => $category->name() === $pushed->name;
        $category = null === $pushed->id
            ? array_find($shelves->categories, $named)
            : array_find($shelves->categories, static fn (Category $category): bool => true === $category->sourceId()?->equals($pushed->id))
                ?? array_find($shelves->categories, static fn (Category $category): bool => null === $category->sourceId() && $named($category));
        if (null === $category) {
            $category = Category::named($pushed->name, \count($shelves->categories), $this->addresses->forShelf($pushed->name, $shelves->categories));
            $this->categories->add($category);
            $shelves->categories[] = $category;
        }
        if (null !== $pushed->id) {
            $category->identify($pushed->id);
            $category->rename($pushed->name);
        }

        return $category;
    }

    public function fileUnder(Product $product, PushedCollection|false|null $pushed, Shelves $shelves): void
    {
        if (false === $pushed) {
            return;
        }
        if (null === $pushed) {
            $product->belongTo(null);

            return;
        }
        $id = (string) $pushed->id;
        if (isset($shelves->collections[$id])) {
            $shelves->collections[$id]->rename($pushed->name);
        } else {
            $shelves->collections[$id] = Collection::pushed($pushed->id, $pushed->name, $shelves->nextCollection++, $this->addresses->forShelf($pushed->name, $shelves->collections));
            $this->collections->add($shelves->collections[$id]);
        }
        $product->belongTo($shelves->collections[$id]);
    }

    /**
     * @param array<string, PushedProduct> $pushed
     * @param array<string, Product>       $known
     *
     * @return array<string, true>
     */
    private static function keptCollections(array $pushed, array $known): array
    {
        $kept = [];
        foreach ($pushed as $item) {
            if ($item->collection instanceof PushedCollection) {
                $kept[(string) $item->collection->id] = true;
            }
        }
        foreach ($known as $id => $product) {
            $collection = $product->collection();
            if (null !== $collection && (!isset($pushed[$id]) || false === $pushed[$id]->collection)) {
                $kept[(string) $collection->sourceId()] = true;
            }
        }

        return $kept;
    }
}
