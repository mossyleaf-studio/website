<?php

declare(strict_types=1);

namespace App\Application\Sales\ReserveCart;

use App\Application\Sales\QuoteIssue;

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
