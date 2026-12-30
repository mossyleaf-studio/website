<?php

declare(strict_types=1);

namespace App\Sales\Application;

use App\Catalogue\Application\UncountedSales;
use App\Sales\Domain\OrderRepository;

final readonly class ServeUncountedSales implements UncountedSales
{
    public function __construct(private OrderRepository $orders)
    {
    }

    public function serve(array $stock, array $leftOut): array
    {
        foreach ($this->orders->uncountedLines($leftOut) as $line) {
            $sku = $line->sku();
            if (isset($stock[$sku]) && $stock[$sku] >= 0) {
                $stock[$sku] -= $line->take($stock[$sku]);
            }
        }

        return $stock;
    }
}
