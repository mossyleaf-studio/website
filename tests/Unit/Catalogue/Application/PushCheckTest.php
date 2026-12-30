<?php

declare(strict_types=1);

namespace App\Tests\Unit\Catalogue\Application;

use App\Catalogue\Application\ReplaceCatalogue\PushCheck;
use App\Catalogue\Application\ReplaceCatalogue\PushedProduct;
use App\Catalogue\Application\ReplaceCatalogue\PushedVariant;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Uid\Ulid;

final class PushCheckTest extends TestCase
{
    public function testAPushAtBothLimitsIsAccepted(): void
    {
        $variants = array_map(static fn (int $n): PushedVariant => new PushedVariant(null, 'SKU-'.$n, 1), range(1, 50));
        $products = array_map(static fn (int $n): PushedProduct => new PushedProduct(new Ulid(), 'REF-'.$n, 'Name', 'Prints', 'Name', 100, 1 === $n ? $variants : []), range(1, 2000));

        self::assertCount(2000, PushCheck::bySourceId($products));
    }
}
