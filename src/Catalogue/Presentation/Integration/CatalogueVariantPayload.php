<?php

declare(strict_types=1);

namespace App\Catalogue\Presentation\Integration;

use App\Catalogue\Application\ReplaceCatalogue\PushedVariant;
use App\Catalogue\Domain\Product;
use App\Catalogue\Domain\ProductVariant;
use Symfony\Component\Validator\Constraints as Assert;

final readonly class CatalogueVariantPayload
{
    public function __construct(
        public string $sku,
        #[Assert\LessThanOrEqual(ProductVariant::MAX_STOCK)]
        public int $stock,
        public ?string $name = null,
        public ?string $format = null,
        public ?string $option = null,
        #[Assert\LessThanOrEqual(Product::MAX_PRICE)]
        public ?int $price = null,
    ) {
    }

    public function pushed(): PushedVariant
    {
        return new PushedVariant($this->name, $this->sku, $this->stock, $this->format, $this->option, $this->price);
    }
}
