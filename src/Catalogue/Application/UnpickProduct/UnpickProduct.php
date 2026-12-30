<?php

declare(strict_types=1);

namespace App\Catalogue\Application\UnpickProduct;

use Symfony\Component\Uid\Ulid;

final readonly class UnpickProduct
{
    public function __construct(
        public Ulid $id,
    ) {
    }
}
