<?php

declare(strict_types=1);

namespace App\Tests\Unit\Catalogue\Domain;

use App\Catalogue\Domain\Category;
use App\Catalogue\Domain\Exception\InvalidSlug;
use App\Catalogue\Domain\Exception\NegativeAmount;
use App\Catalogue\Domain\Exception\ProductRetired;
use App\Catalogue\Domain\PhotoFile;
use App\Catalogue\Domain\Product;
use App\Catalogue\Domain\ProductPhoto;
use App\Catalogue\Domain\ProductVariant;
use App\Shared\Domain\Exception\EmptyText;
use App\Shared\Domain\Exception\NotFound;
use App\Shared\Domain\Exception\OrderMismatch;
use App\Shared\Domain\Exception\TextTooLong;
use App\Shared\Domain\Locale;
use App\Shared\Domain\Translation;
use App\Tests\Support\Stamp;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Uid\Ulid;

final class ProductTest extends TestCase
{
    public function testAPushedProductArrivesHiddenWithItsFieldsTrimmed(): void
    {
        $product = Product::pushed(new Ulid(), ' PRT-FOX ', ' Fox ', ' Prints Fox ', Category::named(' Prints ', 0, 'prints'), 1500, 'prints-fox', 4);

        self::assertSame(['PRT-FOX', 'Fox', 'Prints Fox'], [$product->reference(), $product->name(), $product->displayName()]);
        self::assertSame(['Prints'], [$product->category()->labelIn(Locale::Fr)]);
        self::assertFalse($product->isVisible());
        self::assertSame([], $product->variants());
    }

    public function testAPushOverwritesMossytrunkFieldsAndKeepsTheWebsiteOnes(): void
    {
        $product = self::product();
        $product->describe(Translation::of('Fox print', 'Affiche renard'), Translation::of('A fox among ferns.', ''), Translation::of('', 'Finition : mate'));
        $product->show();
        $product->pick();
        $product->moveTo(7);
        $stickers = Category::named('Stickers', 1, 'stickers');

        $product->synchronise('STK-FOX', 'Fox sticker', 'Stickers Fox sticker', $stickers, 300);

        self::assertSame(['STK-FOX', 'Fox sticker', 'Stickers Fox sticker', 300], [$product->reference(), $product->name(), $product->displayName(), $product->price()]);
        self::assertSame($stickers, $product->category());
        self::assertSame(['prints-fox', 'Affiche renard', 'A fox among ferns.', 7], [$product->slug(), $product->title()->in(Locale::Fr), $product->description()->in(Locale::Fr), $product->position()]);
        self::assertTrue($product->isVisible());
        self::assertTrue($product->isPicked());
    }

    public function testARetiredProductLosesItsVariantsAndComesBackWhenPushedAgain(): void
    {
        $product = self::product();
        $product->pick();
        $product->stock('PRT-FOX-A4', 'A4', 3, 0);
        $first = new \DateTimeImmutable('2026-11-20 10:00');

        $product->retire($first);
        $product->retire(new \DateTimeImmutable('2026-11-21 10:00'));

        self::assertTrue($product->isRetired());
        self::assertSame($first, Stamp::of($product, 'retiredAt'));
        self::assertSame([], $product->variants());

        self::assertTrue($product->isPicked());

        $product->synchronise('PRT-FOX', 'Fox', 'Prints Fox', $product->category(), 1500);

        self::assertFalse($product->isRetired());
        self::assertTrue($product->isPicked());
    }

    public function testVariantsAreRewrittenBySkuInThePushedOrder(): void
    {
        $product = self::product();
        $product->stock('PRT-FOX-A4', 'A4', 3, 0);
        $product->stock('PRT-FOX-A5', 'A5', 8, 1);
        $kept = $product->variants()[1];

        $product->keepVariants(['PRT-FOX-A5', 'PRT-FOX-A3']);
        $product->stock(' PRT-FOX-A3 ', ' A3 ', 1, 0);
        $product->stock('PRT-FOX-A5', 'A5 (148 × 210)', 0, 1);

        self::assertSame(
            [['PRT-FOX-A3', 'A3', 1], ['PRT-FOX-A5', 'A5 (148 × 210)', 0]],
            array_map(static fn (ProductVariant $variant): array => [$variant->sku(), $variant->name(), $variant->stock()], $product->variants()),
        );
        self::assertSame($kept, $product->variants()[1]);
    }

    public function testAProductWithoutVariantsKeepsOneNamelessVariant(): void
    {
        $product = self::product();

        $product->stock('PRT-FOX', ' ', 12, 0);

        self::assertNull($product->variants()[0]->name());
    }

    public function testANegativePriceIsRefused(): void
    {
        $this->expectException(NegativeAmount::class);

        Product::pushed(new Ulid(), 'PRT-FOX', 'Fox', 'Prints Fox', Category::named('Prints', 0, 'prints'), -1, 'prints-fox', 0);
    }

    public function testANegativeStockIsRefused(): void
    {
        $this->expectException(NegativeAmount::class);

        self::product()->stock('PRT-FOX', null, -1, 0);
    }

    public function testAReferenceLongerThanMossytrunkAllowsIsRefused(): void
    {
        $this->expectException(TextTooLong::class);

        self::product()->synchronise(str_repeat('R', Product::MAX_REFERENCE + 1), 'Fox', 'Prints Fox', Category::named('Prints', 0, 'prints'), 1500);
    }

    public function testAProductNeedsAName(): void
    {
        $this->expectException(EmptyText::class);

        self::product()->synchronise('PRT-FOX', ' ', 'Prints Fox', Category::named('Prints', 0, 'prints'), 1500);
    }

    public function testATitleLongerThanItsLimitIsRefused(): void
    {
        $this->expectException(TextTooLong::class);

        self::product()->describe(Translation::of('Fox', str_repeat('é', Product::MAX_TITLE + 1)), Translation::none(), Translation::none());
    }

    public function testARetiredProductCannotBeShown(): void
    {
        $product = self::product();
        $product->retire(new \DateTimeImmutable('2026-11-20 10:00'));

        $this->expectException(ProductRetired::class);

        $product->show();
    }

    public function testAProductIsPickedAndUnpicked(): void
    {
        $product = self::product();
        self::assertFalse($product->isPicked());

        $product->pick();
        $product->pick();
        self::assertTrue($product->isPicked());
        self::assertFalse($product->isVisible());

        $product->unpick();
        $product->unpick();
        self::assertFalse($product->isPicked());
    }

    public function testARetiredProductCannotBePicked(): void
    {
        $product = self::product();
        $product->retire(new \DateTimeImmutable('2026-11-20 10:00'));

        $this->expectException(ProductRetired::class);

        $product->pick();
    }

    public function testTheSlugIsTrimmed(): void
    {
        $product = self::product();

        $product->useSlug(' fox-print-2 ');

        self::assertSame('fox-print-2', $product->slug());
    }

    /**
     * @return iterable<string, array{string}>
     */
    public static function invalidSlugs(): iterable
    {
        yield 'empty' => [' '];
        yield 'capitals' => ['Fox-print'];
        yield 'spaces' => ['fox print'];
        yield 'accents' => ['affiche-renard-é'];
        yield 'a leading dash' => ['-fox'];
        yield 'two dashes in a row' => ['fox--print'];
        yield 'longer than its limit' => [str_repeat('a', Product::MAX_SLUG + 1)];
    }

    #[DataProvider('invalidSlugs')]
    public function testAnInvalidSlugIsRefused(string $slug): void
    {
        $this->expectException(InvalidSlug::class);

        self::product()->useSlug($slug);
    }

    public function testADescriptionLongerThanItsLimitIsRefused(): void
    {
        $this->expectException(TextTooLong::class);

        self::product()->describe(Translation::none(), Translation::of(str_repeat('a', Product::MAX_DESCRIPTION + 1), ''), Translation::none());
    }

    public function testFactsLongerThanTheirLimitAreRefused(): void
    {
        $this->expectException(TextTooLong::class);

        self::product()->describe(Translation::none(), Translation::none(), Translation::of('', str_repeat('a', Product::MAX_FACTS + 1)));
    }

    public function testPhotosAreAddedAfterTheLastOne(): void
    {
        $product = self::product();
        $first = self::photo($product);
        $second = self::photo($product);
        $product->removePhoto($first->id());

        $third = self::photo($product);

        self::assertSame([$second, $third], $product->photos());
        self::assertSame([1, 2], array_map(static fn (ProductPhoto $photo): int => $photo->position(), $product->photos()));
        self::assertSame(['full.webp', 1600, 1200, 'thumb.webp', 600, 450], [$third->file(), $third->width(), $third->height(), $third->thumbFile(), $third->thumbWidth(), $third->thumbHeight()]);
    }

    public function testPhotosAreReordered(): void
    {
        $product = self::product();
        $first = self::photo($product);
        $second = self::photo($product);

        $product->reorderPhotos([(string) $second->id(), (string) $first->id()]);

        self::assertSame([$second, $first], $product->photos());
    }

    public function testAPhotoOfAnotherProductCannotBeRemoved(): void
    {
        $product = self::product();
        self::photo($product);
        $other = self::photo(self::product());

        $this->expectException(NotFound::class);

        $product->removePhoto($other->id());
    }

    public function testPhotosCannotBeReorderedWithAPhotoOfAnotherProduct(): void
    {
        $product = self::product();
        $photo = self::photo($product);
        $other = self::photo(self::product());

        $this->expectException(OrderMismatch::class);

        $product->reorderPhotos([(string) $photo->id(), (string) $other->id()]);
    }

    public function testACategoryWithoutLabelShowsItsMossytrunkName(): void
    {
        self::assertSame('Prints', Category::named('Prints', 0, 'prints')->labelIn(Locale::Fr));
    }

    private static function photo(Product $product): ProductPhoto
    {
        return $product->addPhoto(new Ulid(), new PhotoFile('full.webp', 1600, 1200), new PhotoFile('thumb.webp', 600, 450));
    }

    private static function product(): Product
    {
        return Product::pushed(new Ulid(), 'PRT-FOX', 'Fox', 'Prints Fox', Category::named('Prints', 0, 'prints'), 1500, 'prints-fox', 0);
    }
}
