<?php

declare(strict_types=1);

namespace App\Sales\Presentation\Api\Shop;

use App\Catalogue\Domain\ProductVariant;
use App\Sales\Application\CartLine;
use Symfony\Component\Validator\Constraints as Assert;

final readonly class QuoteLinePayload
{
    public function __construct(
        #[Assert\NotBlank(message: 'text.required')]
        #[Assert\Length(max: ProductVariant::MAX_SKU, maxMessage: 'text.too_long')]
        public string $sku,
        public int $quantity,
    ) {
    }

    public function line(): CartLine
    {
        return new CartLine($this->sku, $this->quantity);
    }
}
