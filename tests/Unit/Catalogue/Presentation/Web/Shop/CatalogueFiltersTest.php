<?php

declare(strict_types=1);

namespace App\Tests\Unit\Catalogue\Presentation\Web\Shop;

use App\Catalogue\Application\ShopCategoryView;
use App\Catalogue\Application\ShopCollectionView;
use App\Catalogue\Application\ShopProductView;
use App\Catalogue\Domain\Category;
use App\Catalogue\Domain\Collection;
use App\Catalogue\Domain\Product;
use App\Catalogue\Presentation\Web\Shop\CatalogueFilters;
use App\Catalogue\Presentation\Web\Shop\CatalogueProps;
use App\Shared\Domain\Translation;
use App\Storefront\Presentation\Web\Shop\ShopUrls;
use App\Storefront\Presentation\Web\Shop\SiteLabels;
use App\Tests\Support\Json;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;
use Symfony\Component\Routing\RequestContext;
use Symfony\Component\Uid\Ulid;

final class CatalogueFiltersTest extends TestCase
{
    public function testEveryProductIsListedUnderTheWholeShopWhenNothingIsChosen(): void
    {
        $data = self::view(self::products());

        self::assertSame(['The whole shop', 4], [$data['title'], \count(Json::array($data, 'products'))]);
        self::assertSame([
            [null, '/shop_listing/en', true],
            ['prints', '/shop_category/en?category=prints', false],
            ['stickers', '/shop_category/en?category=stickers', false],
        ], self::links($data, 'categories'));
        self::assertSame([
            [null, '/shop_listing/en', true],
            ['forest', '/shop_collection/en?collection=forest', false],
            ['meadow', '/shop_collection/en?collection=meadow', false],
        ], self::links($data, 'collections'));
    }

    public function testBothChoicesNarrowTheProductsAndEachLinkKeepsTheOtherOne(): void
    {
        $data = self::view(self::products(), 'prints', 'forest');

        self::assertSame(['prints, Forest', 1], [$data['title'], \count(Json::array($data, 'products'))]);
        self::assertSame([
            [null, '/shop_collection/en?collection=forest', false],
            ['prints', '/shop_category/en?category=prints&collection=forest', true],
            ['stickers', '/shop_category/en?category=stickers&collection=forest', false],
        ], self::links($data, 'categories'));
        self::assertSame([
            [null, '/shop_category/en?category=prints', false],
            ['forest', '/shop_category/en?category=prints&collection=forest', true],
            ['meadow', '/shop_category/en?category=prints&collection=meadow', false],
        ], self::links($data, 'collections'));
    }

    public function testAKnownPairWithNothingInCommonListsNothing(): void
    {
        $data = self::view(self::products(), 'stickers', 'meadow');

        self::assertSame([], $data['products']);
        self::assertArrayHasKey('filters', $data);
    }

    /** @return iterable<string, array{mixed, mixed}> */
    public static function unknownKeys(): iterable
    {
        yield 'unknown category' => ['desert', null];
        yield 'unknown collection' => [null, 'desert'];
        yield 'empty' => [null, ''];
        yield 'not a plain value' => [null, ['forest']];
    }

    #[DataProvider('unknownKeys')]
    public function testAnUnknownChoiceIsNotFound(mixed $category, mixed $collection): void
    {
        $this->expectException(NotFoundHttpException::class);

        self::view(self::products(), $category, $collection);
    }

    public function testAnEmptyShopHasNoFiltersAndNoCollectionMeansNoPicker(): void
    {
        self::assertArrayNotHasKey('filters', self::view([]));
        self::assertSame([], Json::array(self::view([self::product('fern', null, 0)]), 'filters', 'collections'));
    }

    /** @return list<ShopProductView> */
    private static function products(): array
    {
        return [self::product('fern', 'forest', 0), self::product('moss', 'meadow', 1), self::product('bark', null, 2), self::product('leaf', 'forest', 3, 'stickers')];
    }

    /**
     * @param list<ShopProductView> $products
     *
     * @return array<string, mixed>
     */
    private static function view(array $products, mixed $category = null, mixed $collection = null): array
    {
        $request = new Request([], [], ['_route' => 'shop_listing', '_locale' => 'en', '_route_params' => ['_locale' => 'en']]);

        return self::filters()->view($request, $products, false, $category, $collection);
    }

    /**
     * @param array<mixed> $data
     *
     * @return list<array<mixed>>
     */
    private static function links(array $data, string $list): array
    {
        return array_values(array_map(static fn (mixed $item): array => [Json::at($item, 'key'), Json::string($item, 'url'), Json::at($item, 'current')], Json::array($data, 'filters', $list)));
    }

    private static function filters(): CatalogueFilters
    {
        $urls = new ShopUrls(new class implements UrlGeneratorInterface {
            public function setContext(RequestContext $context): void
            {
            }

            public function getContext(): RequestContext
            {
                return new RequestContext();
            }

            /** @param array<string, mixed> $parameters */
            public function generate(string $name, array $parameters = [], int $referenceType = self::ABSOLUTE_PATH): string
            {
                $locale = Json::string($parameters, '_locale');
                unset($parameters['_locale']);

                return '/'.$name.'/'.$locale.([] === $parameters ? '' : '?'.http_build_query($parameters));
            }
        });

        $labels = new SiteLabels(\dirname(__DIR__, 6).'/assets/vue/i18n');

        return new CatalogueFilters($urls, new CatalogueProps($urls, $labels), $labels);
    }

    private static function product(string $slug, ?string $collection, int $position, string $category = 'prints'): ShopProductView
    {
        $product = Product::pushed(new Ulid(), strtoupper($slug), $slug, $slug, Category::named($category, 0, $category), 1000, $slug, $position);
        $view = null;
        if (null !== $collection) {
            $entity = Collection::pushed(new Ulid(), ucfirst($collection), 'forest' === $collection ? 0 : 1, $collection);
            $entity->relabel(Translation::of(ucfirst($collection), ucfirst($collection)));
            $view = ShopCollectionView::of($entity);
        }

        return ShopProductView::of($product, ShopCategoryView::of($product->category()), $view, []);
    }
}
