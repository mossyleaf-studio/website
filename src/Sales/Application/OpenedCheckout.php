<?php

declare(strict_types=1);

namespace App\Sales\Application;

final readonly class OpenedCheckout
{
    public function __construct(
        public string $id,
        public string $url,
    ) {
    }
}
