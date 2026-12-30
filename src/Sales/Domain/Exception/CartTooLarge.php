<?php

declare(strict_types=1);

namespace App\Sales\Domain\Exception;

final class CartTooLarge extends SalesRefusal
{
    public function __construct(int $max)
    {
        parent::__construct('sales.cart_too_large', ['max' => $max]);
    }
}
