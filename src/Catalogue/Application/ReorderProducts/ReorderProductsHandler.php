<?php

declare(strict_types=1);

namespace App\Catalogue\Application\ReorderProducts;

use App\Catalogue\Application\ProductView;
use App\Catalogue\Domain\Product;
use App\Catalogue\Domain\ProductRepository;
use App\Shared\Application\Transaction;
use App\Shared\Domain\Ordering;

final readonly class ReorderProductsHandler
{
    public function __construct(
        private ProductRepository $products,
        private Transaction $transaction,
    ) {
    }

    /** @return list<ProductView> */
    public function __invoke(ReorderProducts $command): array
    {
        $products = $this->products->all();
        Ordering::apply($products, $command->ids);
        $this->transaction->commit();

        usort($products, static fn (Product $a, Product $b): int => $a->position() <=> $b->position());

        return ProductView::list($products);
    }
}
