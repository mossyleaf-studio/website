<?php

declare(strict_types=1);

namespace App\Tests\Unit\Catalogue\Application;

use App\Catalogue\Application\ReplaceCatalogue\CatalogueAddresses;
use App\Catalogue\Application\ReplaceCatalogue\ProductShelving;
use App\Catalogue\Application\ReplaceCatalogue\PushedCategory;
use App\Catalogue\Application\ReplaceCatalogue\PushedProduct;
use App\Catalogue\Application\ReplaceCatalogue\Shelves;
use App\Catalogue\Domain\Category;
use App\Catalogue\Domain\CategoryRepository;
use App\Catalogue\Domain\Collection;
use App\Catalogue\Domain\CollectionRepository;
use App\Catalogue\Domain\Product;
use PHPUnit\Framework\TestCase;
use Symfony\Component\String\Slugger\AsciiSlugger;
use Symfony\Component\Uid\Ulid;

final class ProductShelvingTest extends TestCase
{
    private function shelving(): ProductShelving
    {
        return new ProductShelving(self::createStub(CategoryRepository::class), self::createStub(CollectionRepository::class), new CatalogueAddresses(new AsciiSlugger()));
    }

    public function testTheCategoryWithThePushedIdWinsOverAnUnidentifiedNamesake(): void
    {
        $id = new Ulid();
        $namesake = Category::named('Prints', 0, 'prints');
        $identified = Category::named('Cards', 1, 'cards');
        $identified->identify($id);

        self::assertSame($identified, $this->shelving()->category(new PushedCategory('Prints', $id), new Shelves([$namesake, $identified], [], 0)));
    }

    public function testAnUnidentifiedCategoryOfAnotherNameIsNotTakenOver(): void
    {
        $other = Category::named('Cards', 0, 'cards');

        self::assertNotSame($other, $this->shelving()->category(new PushedCategory('Prints', new Ulid()), new Shelves([$other], [], 0)));
    }

    public function testAProductLeavesACollectionThatIsNotKept(): void
    {
        $product = Product::pushed(new Ulid(), 'REF', 'Name', 'Name', Category::named('Prints', 0, 'prints'), 100, 'name', 0);
        $product->belongTo(Collection::pushed(new Ulid(), 'Autumn', 0, 'autumn'));

        $this->shelving()->removeOrphans(['p' => new PushedProduct(new Ulid(), 'REF', 'Name', 'Prints', 'Name', 100, [], null)], ['p' => $product]);
        self::assertNull($product->collection());
    }
}
