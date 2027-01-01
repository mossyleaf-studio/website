<?php

declare(strict_types=1);

namespace App\Catalogue\Presentation\Web\Shop;

use App\Catalogue\Application\CatalogueQueries;
use App\Catalogue\Application\PhotoView;
use App\Catalogue\Application\ShopProductView;
use App\Catalogue\Domain\ProductFacts;
use App\Shared\Application\Markdown;
use App\Shared\Domain\Locale;
use App\Storefront\Application\StorefrontQueries;
use App\Storefront\Presentation\Web\Shop\ShopDoor;
use App\Storefront\Presentation\Web\Shop\ShopPage;
use App\Storefront\Presentation\Web\Shop\ShopUrls;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Routing\Attribute\Route;

#[AsController]
#[Route('/{_locale}/shop/{slug}', name: 'shop_product', requirements: ['_locale' => 'en|fr', 'slug' => '[a-z0-9-]+'], methods: ['GET'], stateless: true)]
final readonly class ShopProductController
{
    public function __construct(
        private ShopDoor $door,
        private ShopUrls $urls,
        private StorefrontQueries $content,
        private CatalogueQueries $catalogue,
        private CatalogueProps $props,
        private ProductSeo $seo,
        private ShopPage $page,
        private Markdown $markdown,
    ) {
    }

    public function __invoke(Request $request, string $slug, bool $preview = false): Response
    {
        if (!$this->door->admits($preview)) {
            return new RedirectResponse($this->urls->closed());
        }

        $locale = ShopUrls::locale($request);
        $product = $this->catalogue->shopProduct($slug, $preview) ?? throw new NotFoundHttpException();
        $content = $this->content->shop($preview);
        $title = $product->title->in($locale);
        $neighbours = $this->catalogue->neighbours($product, $preview);
        $facts = [...$this->props->variantFacts($product->variants, $locale), ...ProductFacts::rows($product->facts->in($locale))];

        return $this->page->render($request, $preview, $content, [
            'page' => 'product',
            'title' => $title,
            'description' => $this->markdown->parse($product->description->in($locale)),
            'price' => $product->price,
            ...($product->priceVaries ? ['priceVaries' => true] : []),
            'priceNote' => $content->priceNote->in($locale),
            'category' => $this->props->category($product->category, $locale, $preview),
            ...(null === $product->collection ? [] : ['collection' => $this->props->collection($product->collection, $locale, $preview)]),
            ...([] === $facts ? [] : ['facts' => $facts]),
            'photos' => array_map(static fn (PhotoView $photo): array => CatalogueProps::image($photo, $title), $product->photos),
            'variants' => $product->variants,
            'soldOut' => $product->soldOut,
            ...($preview ? ['hidden' => $product->hidden] : []),
            ...([] === $neighbours->formats ? [] : ['formats' => $this->formats($neighbours->formats, $product->id, $locale, $preview)]),
            'related' => $this->props->cards($neighbours->related, $locale, $preview),
        ], $title, seo: $this->seo->of($product, $locale, $request));
    }

    /**
     * @param list<ShopProductView> $products
     *
     * @return list<array<string, mixed>>
     */
    private function formats(array $products, string $current, Locale $locale, bool $preview): array
    {
        return array_map(fn (ShopProductView $product): array => [
            'label' => $product->category->label->in($locale),
            'url' => $this->urls->to('shop_product', $locale, $preview, ['slug' => $product->slug]),
            'price' => $product->price,
            ...($product->priceVaries ? ['priceVaries' => true] : []),
            'soldOut' => $product->soldOut,
            'current' => $product->id === $current,
        ], $products);
    }
}
