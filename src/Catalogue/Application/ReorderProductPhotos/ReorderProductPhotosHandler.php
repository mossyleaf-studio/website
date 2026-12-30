<?php

declare(strict_types=1);

namespace App\Catalogue\Application\ReorderProductPhotos;

use App\Catalogue\Application\ProductView;
use App\Catalogue\Domain\ProductRepository;
use App\Shared\Application\Transaction;

final readonly class ReorderProductPhotosHandler
{
    public function __construct(
        private ProductRepository $products,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(ReorderProductPhotos $command): ProductView
    {
        $product = $this->products->get($command->productId);
        $product->reorderPhotos($command->ids);
        $this->transaction->commit();

        return ProductView::of($product);
    }
}
