<?php

declare(strict_types=1);

namespace App\Catalogue\Application\DeleteProductPhoto;

use App\Catalogue\Domain\ProductRepository;
use App\Shared\Application\Media\MediaSweeper;
use App\Shared\Application\Transaction;

final readonly class DeleteProductPhotoHandler
{
    public function __construct(
        private ProductRepository $products,
        private MediaSweeper $media,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(DeleteProductPhoto $command): void
    {
        $this->products->get($command->productId)->removePhoto($command->photoId);
        $this->transaction->commit();
        $this->media->sweep();
    }
}
