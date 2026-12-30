<?php

declare(strict_types=1);

namespace App\Sales\Application\ReserveCart;

use App\Sales\Application\QuoteIssue;

final readonly class ReservedCart
{
    /**
     * @param array<string, int> $lines
     * @param list<QuoteIssue>   $issues
     */
    public function __construct(
        public array $lines,
        public array $issues,
        public ?int $expiresIn,
    ) {
    }
}
