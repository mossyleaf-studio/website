<?php

declare(strict_types=1);

namespace App\Catalogue\Infrastructure\Media;

use App\Catalogue\Domain\ProductRepository;
use App\Shared\Application\Media\MediaLock;

final readonly class ProductTableMediaLock implements MediaLock
{
    public function __construct(private ProductRepository $products)
    {
    }

    public function acquire(): void
    {
        $this->products->lock();
    }
}
