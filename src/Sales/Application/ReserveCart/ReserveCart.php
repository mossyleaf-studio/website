<?php

declare(strict_types=1);

namespace App\Sales\Application\ReserveCart;

use App\Sales\Application\CartLine;
use App\Shared\Domain\Locale;

final readonly class ReserveCart
{
    /** @param list<CartLine> $lines */
    public function __construct(
        public string $cart,
        public array $lines,
        public bool $preview,
        public Locale $locale,
        public string $client,
    ) {
    }
}
