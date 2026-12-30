<?php

declare(strict_types=1);

namespace App\Catalogue\Infrastructure\Persistence\Doctrine;

use App\Catalogue\Domain\ProductVariant;

final readonly class OnSale
{
    public const string PRODUCT_P = '(EXISTS (SELECT sv.id FROM '.ProductVariant::class.' sv WHERE sv.product = p AND COALESCE(sv.price, p.price) > 0) OR (p.price > 0 AND p.variants IS EMPTY))';
}
