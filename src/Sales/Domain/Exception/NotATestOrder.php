<?php

declare(strict_types=1);

namespace App\Sales\Domain\Exception;

final class NotATestOrder extends SalesRefusal
{
    public function __construct(string $reference)
    {
        parent::__construct('sales.not_a_test_order', ['reference' => $reference]);
    }
}
