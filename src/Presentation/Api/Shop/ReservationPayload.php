<?php

declare(strict_types=1);

namespace App\Presentation\Api\Shop;

use App\Application\Sales\CartLine;
use App\Application\Sales\CartPricer;
use App\Domain\Sales\Reservation;
use Symfony\Component\Validator\Constraints as Assert;

final readonly class ReservationPayload
{
    /** @param list<QuoteLinePayload> $lines */
    public function __construct(
        #[Assert\Regex(pattern: Reservation::CART_PATTERN, message: 'id.invalid')]
        public string $cart,
        #[Assert\Count(max: CartPricer::MAX_LINES)]
        #[Assert\Valid]
        public array $lines = [],
    ) {
    }

    /** @return list<CartLine> */
    public function lines(): array
    {
        return array_map(static fn (QuoteLinePayload $line): CartLine => $line->line(), $this->lines);
    }
}
