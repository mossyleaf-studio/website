<?php

declare(strict_types=1);

namespace App\Catalogue\Application\HideProduct;

use App\Catalogue\Application\ProductView;
use App\Catalogue\Domain\ProductRepository;
use App\Shared\Application\Transaction;

final readonly class HideProductHandler
{
    public function __construct(
        private ProductRepository $products,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(HideProduct $command): ProductView
    {
        $product = $this->products->get($command->id);
        $product->hide();
        $this->transaction->commit();

        return ProductView::of($product);
    }
}
