<?php

declare(strict_types=1);

namespace App\Sales\Domain\Exception;

use App\Shared\Domain\Exception\DomainException;

final class CartTooLarge extends DomainException
{
    public function __construct(int $max)
    {
        parent::__construct('sales.cart_too_large', ['max' => $max]);
    }
}
