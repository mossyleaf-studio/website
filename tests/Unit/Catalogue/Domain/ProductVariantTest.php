<?php

declare(strict_types=1);

namespace App\Tests\Unit\Catalogue\Domain;

use App\Catalogue\Domain\Category;
use App\Catalogue\Domain\Product;
use App\Catalogue\Domain\ProductVariant;
use App\Shared\Domain\Exception\TextTooLong;
use App\Shared\Domain\ItemLength;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Uid\Ulid;

final class ProductVariantTest extends TestCase
{
    /** @return iterable<string, array{int, int, int, int}> */
    public static function takes(): iterable
    {
        yield 'less than the stock' => [5, 2, 2, 3];
        yield 'exactly the stock' => [5, 5, 5, 0];
        yield 'more than the stock gives only what is there' => [5, 8, 5, 0];
        yield 'from nothing' => [0, 3, 0, 0];
        yield 'nothing' => [5, 0, 0, 5];
        yield 'a negative quantity takes nothing' => [5, -2, 0, 5];
    }

    #[DataProvider('takes')]
    public function testTakingReturnsWhatTheVariantReallyGaveAndNeverGoesBelowZero(int $stock, int $quantity, int $taken, int $left): void
    {
        $variant = self::variant($stock);

        self::assertSame($taken, $variant->take($quantity));
        self::assertSame($left, $variant->stock());
    }

    public function testGivingBackAddsTheUnitsAgain(): void
    {
        $variant = self::variant(5);
        $taken = $variant->take(8);

        $variant->giveBack($taken);
        $variant->giveBack(2);

        self::assertSame(7, $variant->stock());
    }

    public function testTheFormatAndTheOptionAreTrimmedAndAnEmptyOneIsNone(): void
    {
        $variant = self::variant(1);

        $variant->rewrite('15x15 · green', 1, 0, ' 15x15 ', '  ');

        self::assertSame(['15x15', null], [$variant->format(), $variant->option()]);
    }

    /** @return iterable<string, array{?string, ?string}> */
    public static function tooLong(): iterable
    {
        yield 'a format' => [str_repeat('f', ProductVariant::MAX_NAME + 1), null];
        yield 'an option' => [null, str_repeat('o', ProductVariant::MAX_NAME + 1)];
    }

    #[DataProvider('tooLong')]
    public function testAFormatOrAnOptionIsAsShortAsAName(?string $format, ?string $option): void
    {
        $this->expectException(TextTooLong::class);

        self::variant(1)->rewrite(null, 1, 0, $format, $option);
    }

    public function testASkuIsNoLongerThanAnOrderLineKeeps(): void
    {
        try {
            new ProductVariant(Product::pushed(new Ulid(), 'PRT-FOX', 'Fox', 'Prints Fox', Category::named('Prints', 0, 'prints'), 1500, 'prints-fox', 0), str_repeat('s', ItemLength::SKU + 1), null, 1, 0);
            self::fail('The SKU was taken.');
        } catch (TextTooLong $refusal) {
            self::assertSame((new TextTooLong('sku', 320))->parameters(), $refusal->parameters());
        }
    }

    private static function variant(int $stock): ProductVariant
    {
        return new ProductVariant(Product::pushed(new Ulid(), 'PRT-FOX', 'Fox', 'Prints Fox', Category::named('Prints', 0, 'prints'), 1500, 'prints-fox', 0), 'PRT-FOX-A4', 'A4', $stock, 0);
    }
}
