<?php

declare(strict_types=1);

namespace App\Catalogue\Application\ReplaceCatalogue;

use App\Catalogue\Domain\Category;
use App\Catalogue\Domain\CategoryRepository;
use App\Catalogue\Domain\Collection;
use App\Catalogue\Domain\CollectionRepository;
use App\Catalogue\Domain\Exception\CatalogueTooLarge;
use App\Catalogue\Domain\Exception\DuplicateEntry;
use App\Catalogue\Domain\Exception\EmptyCatalogue;
use App\Catalogue\Domain\Exception\ProductRefused;
use App\Catalogue\Domain\Product;
use App\Catalogue\Domain\ProductRepository;
use App\Convention\Application\ReplaceEvents\ReplaceEvents;
use App\Convention\Application\ReplaceEvents\ReplaceEventsHandler;
use App\Sales\Domain\OrderLine;
use App\Sales\Domain\OrderRepository;
use App\Shared\Application\AtomicChange;
use App\Shared\Application\Transaction;
use App\Shared\Domain\Exception\DomainException;
use Psr\Clock\ClockInterface;
use Symfony\Component\String\Slugger\SluggerInterface;

final readonly class ReplaceCatalogueHandler
{
    private const int MAX_PRODUCTS = 2000;
    private const int MAX_VARIANTS = 50;
    public const string SLUG_LOCALE = 'fr';
    private const string SLUG_FALLBACK = 'product';
    private const int SLUG_SUFFIX_ROOM = 8;

    public function __construct(
        private ProductRepository $products,
        private CategoryRepository $categories,
        private SluggerInterface $slugger,
        private ClockInterface $clock,
        private AtomicChange $atomicChange,
        private Transaction $transaction,
        private OrderRepository $orders,
        private CollectionRepository $collections,
        private ReplaceEventsHandler $replaceEvents,
    ) {
    }

    public function __invoke(ReplaceCatalogue $command): CatalogueReport
    {
        $pushed = self::bySourceId($command->products);

        return $this->atomicChange->apply(function () use ($pushed, $command): CatalogueReport {
            $report = $this->replace($pushed, $command->leftOut);
            if (null !== $command->events) {
                ($this->replaceEvents)(new ReplaceEvents($command->events));
            }

            return $report;
        });
    }

    /**
     * @param list<PushedProduct> $products
     *
     * @return array<string, PushedProduct>
     */
    private static function bySourceId(array $products): array
    {
        if ([] === $products) {
            throw new EmptyCatalogue();
        }
        if (\count($products) > self::MAX_PRODUCTS) {
            throw new CatalogueTooLarge('products', self::MAX_PRODUCTS);
        }

        $byId = $references = $skus = [];
        foreach ($products as $product) {
            $id = (string) $product->id;
            if (isset($byId[$id])) {
                throw new DuplicateEntry('id', $id);
            }
            if (isset($references[$product->reference])) {
                throw new DuplicateEntry('reference', $product->reference);
            }
            $byId[$id] = $product;
            $references[$product->reference] = true;

            if (\count($product->variants) > self::MAX_VARIANTS) {
                throw new CatalogueTooLarge('variants', self::MAX_VARIANTS);
            }
            foreach ($product->variants as $variant) {
                if (isset($skus[$variant->sku])) {
                    throw new DuplicateEntry('sku', $variant->sku);
                }
                $skus[$variant->sku] = true;
            }
        }

        return $byId;
    }

    /**
     * @param array<string, PushedProduct> $pushed
     * @param list<string>                 $leftOut
     */
    private function replace(array $pushed, array $leftOut): CatalogueReport
    {
        $this->products->lock();
        [$known, $retired] = $this->keepPushedRetireTheRest($pushed);
        $this->removeOrphans(self::keptCollections($pushed, $known), $known);
        $this->transaction->commit();

        $slugs = [];
        $position = 0;
        foreach ($known as $product) {
            $slugs[$product->slug()] = true;
            $position = max($position, $product->position() + 1);
        }
        $sold = $this->uncountedLinesBySku($leftOut);
        $categories = $this->categories->all();
        [$collections, $nextCollection] = $this->collectionsBySourceId();

        foreach ($pushed as $id => $item) {
            try {
                $category = $this->category($item->category, $categories);
                $product = $known[$id] ?? null;
                if (null === $product) {
                    $product = Product::pushed($item->id, $item->reference, $item->name, $item->displayName, $category, $item->price, $this->freeSlug($item->displayName, $slugs), $position++);
                    $this->products->add($product);
                } else {
                    $product->synchronise($item->reference, $item->name, $item->displayName, $category, $item->price);
                }
                $this->fileUnder($product, $item->collection, $collections, $nextCollection);
                foreach ($item->variants as $index => $variant) {
                    $product->stock($variant->sku, $variant->name, self::unsold($variant->stock, $sold[trim($variant->sku)] ?? []), $index, $variant->format, $variant->option, $variant->price);
                }
            } catch (DomainException $reason) {
                throw new ProductRefused($item->reference, $reason);
            }
        }

        $updated = \count(array_intersect_key($pushed, $known));

        return new CatalogueReport(\count($pushed) - $updated, $updated, $retired);
    }

    /**
     * @param array<string, PushedProduct> $pushed
     *
     * @return array{array<string, Product>, int}
     */
    private function keepPushedRetireTheRest(array $pushed): array
    {
        $now = $this->clock->now();
        $known = [];
        $retired = 0;
        foreach ($this->products->all() as $product) {
            $id = (string) $product->sourceId();
            $known[$id] = $product;
            if (isset($pushed[$id])) {
                $product->keepVariants(array_map(static fn (PushedVariant $variant): string => $variant->sku, $pushed[$id]->variants));
            } elseif (!$product->isRetired()) {
                $product->retire($now);
                ++$retired;
            }
        }

        return [$known, $retired];
    }

    /**
     * @param list<string> $leftOut
     *
     * @return array<string, list<OrderLine>>
     */
    private function uncountedLinesBySku(array $leftOut): array
    {
        $sold = [];
        foreach ($this->orders->uncountedLines($leftOut) as $line) {
            $sold[$line->sku()][] = $line;
        }

        return $sold;
    }

    /** @return array{array<string, Collection>, int} */
    private function collectionsBySourceId(): array
    {
        $collections = [];
        $next = 0;
        foreach ($this->collections->all() as $collection) {
            $collections[(string) $collection->sourceId()] = $collection;
            $next = max($next, $collection->position() + 1);
        }

        return [$collections, $next];
    }

    /**
     * @param list<Category> $categories
     */
    private function category(PushedCategory $pushed, array &$categories): Category
    {
        $named = static fn (Category $category): bool => $category->name() === $pushed->name;
        $category = null === $pushed->id
            ? array_find($categories, $named)
            : array_find($categories, static fn (Category $category): bool => true === $category->sourceId()?->equals($pushed->id))
                ?? array_find($categories, static fn (Category $category): bool => null === $category->sourceId() && $named($category));
        if (null === $category) {
            $category = Category::named($pushed->name, \count($categories), $this->address($pushed->name, $categories));
            $this->categories->add($category);
            $categories[] = $category;
        }
        if (null !== $pushed->id) {
            $category->identify($pushed->id);
            $category->rename($pushed->name);
        }

        return $category;
    }

    /**
     * @param array<string, Collection> $collections
     */
    private function fileUnder(Product $product, PushedCollection|false|null $pushed, array &$collections, int &$next): void
    {
        if (false === $pushed) {
            return;
        }
        if (null === $pushed) {
            $product->belongTo(null);

            return;
        }
        $id = (string) $pushed->id;
        if (isset($collections[$id])) {
            $collections[$id]->rename($pushed->name);
        } else {
            $collections[$id] = Collection::pushed($pushed->id, $pushed->name, $next++, $this->address($pushed->name, $collections));
            $this->collections->add($collections[$id]);
        }
        $product->belongTo($collections[$id]);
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

    /**
     * @param array<string, true>    $kept
     * @param array<string, Product> $known
     */
    private function removeOrphans(array $kept, array $known): void
    {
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

    /** @param list<OrderLine> $lines */
    private static function unsold(int $pushed, array $lines): int
    {
        if ($pushed < 0) {
            return $pushed;
        }
        foreach ($lines as $line) {
            $pushed -= $line->take($pushed);
        }

        return $pushed;
    }

    /**
     * @param array<Category|Collection> $rows
     */
    private function address(string $name, array $rows): string
    {
        $slug = $this->slugger->slug($name, '-', self::SLUG_LOCALE)->lower()->toString();

        return array_any($rows, static fn (Category|Collection $row): bool => $row->slug() === $slug) ? '' : $slug;
    }

    /**
     * @param array<string, true> $taken
     */
    private function freeSlug(string $displayName, array &$taken): string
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
