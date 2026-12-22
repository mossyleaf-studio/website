<?php

declare(strict_types=1);

namespace App\Application\Sales;

final readonly class AddressSuggestion
{
    public function __construct(
        public string $line1,
        public string $postalCode,
        public string $city,
    ) {
    }
}
