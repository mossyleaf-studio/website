<?php

declare(strict_types=1);

namespace App\Catalogue\Application\ReplaceCatalogue;

use App\Catalogue\Domain\Exception\CatalogueTooLarge;
use App\Catalogue\Domain\Exception\EmptyCatalogue;
use App\Shared\Domain\Exception\DuplicateEntry;

final class PushCheck
{
    private const int MAX_PRODUCTS = 2000;
    private const int MAX_VARIANTS = 50;

    /**
     * @param list<PushedProduct> $products
     *
     * @return array<string, PushedProduct>
     */
    public static function bySourceId(array $products): array
    {
        if ([] === $products) {
            throw new EmptyCatalogue();
        }
        if (\count($products) > self::MAX_PRODUCTS) {
            throw new CatalogueTooLarge('products', self::MAX_PRODUCTS);
        }

        $byId = $references = $skus = [];
        foreach ($products as $product) {
            $id = (string) $product->id;
            if (isset($byId[$id])) {
                throw new DuplicateEntry('id', $id);
            }
            if (isset($references[$product->reference])) {
                throw new DuplicateEntry('reference', $product->reference);
            }
            $byId[$id] = $product;
            $references[$product->reference] = true;

            if (\count($product->variants) > self::MAX_VARIANTS) {
                throw new CatalogueTooLarge('variants', self::MAX_VARIANTS);
            }
            foreach ($product->variants as $variant) {
                if (isset($skus[$variant->sku])) {
                    throw new DuplicateEntry('sku', $variant->sku);
                }
                $skus[$variant->sku] = true;
            }
        }

        return $byId;
    }
}
