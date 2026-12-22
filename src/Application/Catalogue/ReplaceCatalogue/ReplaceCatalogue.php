<?php

declare(strict_types=1);

namespace App\Application\Catalogue\ReplaceCatalogue;

final readonly class ReplaceCatalogue
{
    /**
     * @param list<PushedProduct> $products
     * @param list<string>        $leftOut
     */
    public function __construct(public array $products, public array $leftOut = [])
    {
    }
}
