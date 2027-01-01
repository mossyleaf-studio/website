<?php

declare(strict_types=1);

namespace App\Tests\Unit\Catalogue\Application;

use App\Catalogue\Application\ShopCategoryView;
use App\Catalogue\Application\ShopProductView;
use App\Catalogue\Domain\Category;
use App\Catalogue\Domain\Product;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Uid\Ulid;

final class ShopProductViewTest extends TestCase
{
    public function testAProductIsSoldOutWhenNoVariantCanBeBought(): void
    {
        $product = self::product(['PRT-FOX-A4' => 3, 'PRT-FOX-A5' => 1]);

        self::assertFalse(self::view($product, [])->soldOut);
        self::assertFalse(self::view($product, ['PRT-FOX-A4' => 3])->soldOut);
        self::assertTrue(self::view($product, ['PRT-FOX-A4' => 3, 'PRT-FOX-A5' => 1])->soldOut);
    }

    public function testAProductWithoutVariantIsSoldOut(): void
    {
        self::assertTrue(self::view(self::product([]), [])->soldOut);
    }

    public function testEachVariantLosesTheUnitsHeldOnItsOwnSkuOnly(): void
    {
        $view = self::view(self::product(['PRT-FOX-A4' => 5, 'PRT-FOX-A5' => 5]), ['PRT-FOX-A4' => 2]);

        self::assertSame([3, 5], array_map(static fn ($variant): int => $variant->available, $view->variants));
    }

    public function testThePriceIsTheLowestOfTheVariantsOnSaleAndSaysWhenTheyDiffer(): void
    {
        $product = self::product([]);
        $product->stock('PRT-FOX-A4', 'A4', 0, 0);
        $product->stock('PRT-FOX-A5', 'A5', 2, 1, price: 300);
        $product->stock('PRT-FOX-A6', 'A6', 2, 2, price: 0);

        $view = self::view($product, []);

        self::assertSame([300, true], [$view->price, $view->priceVaries]);
        self::assertSame([['PRT-FOX-A4', 1500], ['PRT-FOX-A5', 300]], array_map(static fn ($variant): array => [$variant->sku, $variant->price], $view->variants));
    }

    public function testVariantsAtTheSamePriceDoNotVary(): void
    {
        $product = self::product([]);
        $product->stock('PRT-FOX-A4', 'A4', 1, 0);
        $product->stock('PRT-FOX-A5', 'A5', 1, 1, price: 1500);

        self::assertSame([1500, false], [self::view($product, [])->price, self::view($product, [])->priceVaries]);
    }

    /** @return iterable<string, array{list<array{?string, ?string}>, list<array{?string, ?string}>}> */
    public static function parts(): iterable
    {
        yield 'a single variant with a format' => [[['15x15', null]], [['15x15', null]]];
        yield 'a single variant with an option' => [[[null, 'green']], [[null, 'green']]];
        yield 'every variant has both' => [[['15x15', 'green'], ['8x8', 'green']], [['15x15', 'green'], ['8x8', 'green']]];
        yield 'one lacks the option' => [[['15x15', 'green'], ['8x8', null]], [[null, null], [null, null]]];
        yield 'one lacks the format' => [[[null, 'green'], ['8x8', 'red']], [[null, null], [null, null]]];
        yield 'two share a combination' => [[['8x8', 'green'], ['8x8', 'green']], [[null, null], [null, null]]];
    }

    /**
     * @param list<array{?string, ?string}> $pushed
     * @param list<array{?string, ?string}> $shown
     */
    #[DataProvider('parts')]
    public function testThePartsAreKeptForASingleVariantOrWhenTheyTellEveryVariantApart(array $pushed, array $shown): void
    {
        $product = self::product([]);
        foreach ($pushed as $position => [$format, $option]) {
            $product->stock('PRT-FOX-'.$position, null, 1, $position, $format, $option);
        }

        self::assertSame($shown, array_map(static fn ($variant): array => [$variant->format, $variant->option], self::view($product, [])->variants));
    }

    /** @param array<string, int> $stocks */
    private static function product(array $stocks): Product
    {
        $product = Product::pushed(new Ulid(), 'PRT-FOX', 'Fox', 'Prints Fox', Category::named('Prints', 0, 'prints'), 1500, 'prints-fox', 0);
        $position = 0;
        foreach ($stocks as $sku => $stock) {
            $product->stock((string) $sku, 'V'.$position, $stock, $position++);
        }

        return $product;
    }

    /** @param array<string, int> $held */
    private static function view(Product $product, array $held): ShopProductView
    {
        return ShopProductView::of($product, ShopCategoryView::of($product->category()), null, $held);
    }
}
