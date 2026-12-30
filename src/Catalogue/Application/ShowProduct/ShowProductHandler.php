<?php

declare(strict_types=1);

namespace App\Catalogue\Application\ShowProduct;

use App\Catalogue\Application\ProductView;
use App\Catalogue\Domain\ProductRepository;
use App\Shared\Application\Transaction;

final readonly class ShowProductHandler
{
    public function __construct(
        private ProductRepository $products,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(ShowProduct $command): ProductView
    {
        $product = $this->products->get($command->id);
        $product->show();
        $this->transaction->commit();

        return ProductView::of($product);
    }
}
