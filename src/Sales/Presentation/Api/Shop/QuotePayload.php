<?php

declare(strict_types=1);

namespace App\Sales\Presentation\Api\Shop;

use App\Sales\Application\CartLine;
use App\Sales\Application\CartPricer;
use App\Sales\Domain\Reservation;
use Symfony\Component\Validator\Constraints as Assert;

final readonly class QuotePayload
{
    /** @param list<QuoteLinePayload> $lines */
    public function __construct(
        #[Assert\Count(max: CartPricer::MAX_LINES)]
        #[Assert\Valid]
        public array $lines,
        public ?string $country = null,
        #[Assert\Regex(pattern: Reservation::CART_PATTERN, message: 'id.invalid')]
        public ?string $cart = null,
    ) {
    }

    /** @return list<CartLine> */
    public function lines(): array
    {
        return array_map(static fn (QuoteLinePayload $line): CartLine => $line->line(), $this->lines);
    }
}
