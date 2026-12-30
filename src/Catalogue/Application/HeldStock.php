<?php

declare(strict_types=1);

namespace App\Catalogue\Application;

interface HeldStock
{
    /** @return array<string, int> */
    public function byOthers(?string $cart): array;

    /** @return array<string, int> */
    public function byOrdersOf(string $cart): array;
}
