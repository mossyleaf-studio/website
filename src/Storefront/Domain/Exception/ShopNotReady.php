<?php

declare(strict_types=1);

namespace App\Storefront\Domain\Exception;

use App\Shared\Domain\Exception\DetailedRefusal;

final class ShopNotReady extends StorefrontRefusal implements DetailedRefusal
{
    /** @param list<string> $blockers */
    public function __construct(private readonly array $blockers)
    {
        parent::__construct('content.shop_not_ready', ['count' => \count($blockers)]);
    }

    public function details(): array
    {
        return ['blockers' => $this->blockers];
    }
}
