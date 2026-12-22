<?php

declare(strict_types=1);

namespace App\Application\Sales\ReserveCart;

use App\Application\Sales\CartLine;
use App\Domain\Shared\Locale;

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
