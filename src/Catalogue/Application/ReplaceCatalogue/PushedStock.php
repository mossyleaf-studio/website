<?php

declare(strict_types=1);

namespace App\Catalogue\Application\ReplaceCatalogue;

use App\Catalogue\Application\UncountedSales;

final readonly class PushedStock
{
    public function __construct(private UncountedSales $uncountedSales)
    {
    }

    /**
     * @param array<string, PushedProduct> $pushed
     * @param list<string>                 $leftOut
     *
     * @return array<string, int>
     */
    public function afterSales(array $pushed, array $leftOut): array
    {
        return $this->uncountedSales->serve(self::bySku($pushed), $leftOut);
    }

    /**
     * @param array<string, PushedProduct> $pushed
     *
     * @return array<string, int>
     */
    private static function bySku(array $pushed): array
    {
        $stock = [];
        foreach ($pushed as $item) {
            foreach ($item->variants as $variant) {
                $stock[$variant->sku] = $variant->stock;
            }
        }

        return $stock;
    }
}
