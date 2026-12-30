<?php

declare(strict_types=1);

namespace App\Catalogue\Application\ReplaceCatalogue;

use App\Catalogue\Domain\Exception\ProductRefused;
use App\Catalogue\Domain\Product;
use App\Catalogue\Domain\ProductRepository;
use App\Shared\Application\AtomicChange;
use App\Shared\Application\Transaction;
use App\Shared\Domain\Exception\DomainException;
use Psr\Clock\ClockInterface;

final readonly class ReplaceCatalogueHandler
{
    public function __construct(
        private ProductRepository $products,
        private ProductShelving $shelving,
        private CatalogueAddresses $addresses,
        private PushedStock $pushedStock,
        private ClockInterface $clock,
        private AtomicChange $atomicChange,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(ReplaceCatalogue $command): CatalogueReport
    {
        $pushed = PushCheck::bySourceId($command->products);

        return $this->atomicChange->apply(fn (): CatalogueReport => $this->replace($pushed, $command->leftOut));
    }

    /**
     * @param array<string, PushedProduct> $pushed
     * @param list<string>                 $leftOut
     */
    private function replace(array $pushed, array $leftOut): CatalogueReport
    {
        $this->products->lock();
        [$known, $retired] = $this->keepPushedRetireTheRest($pushed);
        $this->shelving->removeOrphans($pushed, $known);
        $this->transaction->commit();

        $slugs = [];
        $position = 0;
        foreach ($known as $product) {
            $slugs[$product->slug()] = true;
            $position = max($position, $product->position() + 1);
        }
        $stock = $this->pushedStock->afterSales($pushed, $leftOut);
        $shelves = $this->shelving->open();

        foreach ($pushed as $id => $item) {
            try {
                $category = $this->shelving->category($item->category, $shelves);
                $product = $known[$id] ?? null;
                if (null === $product) {
                    $product = Product::pushed($item->id, $item->reference, $item->name, $item->displayName, $category, $item->price, $this->addresses->forProduct($item->displayName, $slugs), $position++);
                    $this->products->add($product);
                } else {
                    $product->synchronise($item->reference, $item->name, $item->displayName, $category, $item->price);
                }
                $this->shelving->fileUnder($product, $item->collection, $shelves);
                foreach ($item->variants as $index => $variant) {
                    $product->stock($variant->sku, $variant->name, $stock[$variant->sku], $index, $variant->format, $variant->option, $variant->price);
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
}
