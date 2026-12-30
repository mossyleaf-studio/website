<?php

declare(strict_types=1);

namespace App\Catalogue\Application;

use App\Catalogue\Domain\ProductRepository;
use App\Shared\Application\Media\FilesInUse;

final readonly class ProductPhotoFiles implements FilesInUse
{
    public function __construct(private ProductRepository $products)
    {
    }

    public function files(): array
    {
        return $this->products->photoFiles();
    }
}
