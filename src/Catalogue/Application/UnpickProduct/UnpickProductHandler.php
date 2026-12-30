<?php

declare(strict_types=1);

namespace App\Catalogue\Application\UnpickProduct;

use App\Catalogue\Application\ProductView;
use App\Catalogue\Domain\ProductRepository;
use App\Shared\Application\Transaction;

final readonly class UnpickProductHandler
{
    public function __construct(
        private ProductRepository $products,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(UnpickProduct $command): ProductView
    {
        $product = $this->products->get($command->id);
        $product->unpick();
        $this->transaction->commit();

        return ProductView::of($product);
    }
}
