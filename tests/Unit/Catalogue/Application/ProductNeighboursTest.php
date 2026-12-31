<?php

declare(strict_types=1);

namespace App\Tests\Unit\Catalogue\Application;

use App\Catalogue\Application\ProductNeighbours;
use App\Catalogue\Application\ShopCategoryView;
use App\Catalogue\Application\ShopCollectionView;
use App\Catalogue\Application\ShopProductView;
use App\Catalogue\Domain\Category;
use App\Catalogue\Domain\Collection;
use App\Catalogue\Domain\Product;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Uid\Ulid;

final class ProductNeighboursTest extends TestCase
{
    public function testEachCategoryOfTheSameDrawingGivesOneFormatInCategoryOrder(): void
    {
        $current = self::view('print', 'Prints', 1, 'Écureuil', 0);
        $shop = [
            self::view('keychain-out', 'Keychains', 2, 'écureuil', 0),
            self::view('keychain', 'Keychains', 2, 'ÉCUREUIL', 3),
            self::view('print-other', 'Prints', 1, 'Écureuil', 3),
            $current,
            self::view('sticker', 'Stickers', 0, 'Écureuil', 0),
            self::view('sticker-second', 'Stickers', 0, 'Écureuil', 0),
        ];

        self::assertSame(['sticker', 'print', 'keychain'], self::slugs(ProductNeighbours::of($current, $shop)->formats));
        self::assertSame(['sticker', 'print'], self::slugs(ProductNeighbours::of($current, [$current, $shop[4]])->formats));
    }

    public function testAProductAloneInItsNameOrWithoutACollectionHasNoFormat(): void
    {
        $fox = self::view('fox', 'Prints', 1, 'Fox', 1);
        $others = [
            self::view('owl', 'Stickers', 0, 'Owl', 1),
            self::view('fox-elsewhere', 'Stickers', 0, 'Fox', 1, 'market'),
            self::view('fox-nowhere', 'Stickers', 0, 'Fox', 1, null),
            self::view('fox-again', 'Prints', 1, 'Fox', 1),
        ];
        $loose = self::view('loose', 'Prints', 1, 'Fox', 1, null);

        self::assertSame([], ProductNeighbours::of($fox, [$fox, ...$others])->formats);
        self::assertSame([], ProductNeighbours::of($loose, [$loose, ...$others])->formats);
    }

    private static function view(string $slug, string $category, int $position, string $name, int $stock, ?string $collection = 'forest'): ShopProductView
    {
        $product = Product::pushed(new Ulid(), 'REF', $name, $category.' '.$name, Category::named($category, $position, strtolower($category)), 500, $slug, 0);
        $product->stock($slug, null, $stock, 0);

        return ShopProductView::of($product, ShopCategoryView::of($product->category()), null === $collection ? null : ShopCollectionView::of(Collection::pushed(new Ulid(), $collection, 0, $collection)), []);
    }

    /**
     * @param list<ShopProductView> $products
     *
     * @return list<string>
     */
    private static function slugs(array $products): array
    {
        return array_map(static fn (ShopProductView $product): string => $product->slug, $products);
    }
}
