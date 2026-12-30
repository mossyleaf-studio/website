<?php

declare(strict_types=1);

namespace App\Catalogue\Application;

interface UncountedSales
{
    /**
     * @param array<string, int> $stock
     * @param list<string>       $leftOut
     *
     * @return array<string, int>
     */
    public function serve(array $stock, array $leftOut): array;
}
