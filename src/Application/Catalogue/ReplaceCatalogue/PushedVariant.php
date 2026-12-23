<?php

declare(strict_types=1);

namespace App\Application\Catalogue\ReplaceCatalogue;

final readonly class PushedVariant
{
    public string $sku;

    public function __construct(
        public ?string $name,
        string $sku,
        public int $stock,
        public ?string $format = null,
        public ?string $option = null,
        public ?int $price = null,
    ) {
        $this->sku = trim($sku);
    }
}
