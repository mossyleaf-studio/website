<?php

declare(strict_types=1);

namespace App\Sales\Application\PlaceOrder;

use App\Sales\Application\CartLine;
use App\Sales\Domain\Delivery;
use App\Shared\Domain\Locale;

final readonly class PlaceOrder
{
    /** @param list<CartLine> $lines */
    public function __construct(
        public array $lines,
        public string $country,
        public Delivery $delivery,
        public Locale $locale,
        public bool $preview,
        public int $expectedTotal,
        public ?string $cart = null,
    ) {
    }
}
