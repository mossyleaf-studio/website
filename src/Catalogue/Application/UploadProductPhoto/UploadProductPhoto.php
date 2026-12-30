<?php

declare(strict_types=1);

namespace App\Catalogue\Application\UploadProductPhoto;

use Symfony\Component\Uid\Ulid;

final readonly class UploadProductPhoto
{
    public function __construct(
        public Ulid $productId,
        public string $path,
    ) {
    }
}
