<?php

declare(strict_types=1);

namespace App\Catalogue\Application\PickProduct;

use App\Catalogue\Application\ProductView;
use App\Catalogue\Domain\ProductRepository;
use App\Shared\Application\Transaction;

final readonly class PickProductHandler
{
    public function __construct(
        private ProductRepository $products,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(PickProduct $command): ProductView
    {
        $product = $this->products->get($command->id);
        $product->pick();
        $this->transaction->commit();

        return ProductView::of($product);
    }
}
