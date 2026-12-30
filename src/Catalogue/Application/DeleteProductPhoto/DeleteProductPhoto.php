<?php

declare(strict_types=1);

namespace App\Catalogue\Application\DeleteProductPhoto;

use Symfony\Component\Uid\Ulid;

final readonly class DeleteProductPhoto
{
    public function __construct(
        public Ulid $productId,
        public Ulid $photoId,
    ) {
    }
}
