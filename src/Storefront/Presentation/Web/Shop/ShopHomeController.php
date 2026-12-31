<?php

declare(strict_types=1);

namespace App\Storefront\Presentation\Web\Shop;

use App\Catalogue\Application\CatalogueQueries;
use App\Catalogue\Application\ShopProductView;
use App\Catalogue\Presentation\Web\Shop\CatalogueProps;
use App\Content\Presentation\Web\Shop\LocalizedArtwork;
use App\Convention\Application\ConventionQueries;
use App\Convention\Presentation\Web\Shop\LocalizedConvention;
use App\Shared\Application\Markdown;
use App\Storefront\Application\StorefrontQueries;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\Routing\Attribute\Route;

#[AsController]
#[Route('/{_locale}/', name: 'shop_home', requirements: ['_locale' => 'en|fr'], methods: ['GET'], stateless: true)]
final readonly class ShopHomeController
{
    private const int SHOWN = 12;

    public function __construct(
        private ShopDoor $door,
        private ShopUrls $urls,
        private StorefrontQueries $queries,
        private CatalogueQueries $catalogue,
        private CatalogueProps $props,
        private ShopPage $page,
        private ConventionQueries $conventions,
        private StudioSeo $seo,
        private Markdown $markdown,
    ) {
    }

    public function __invoke(Request $request, bool $preview = false): Response
    {
        if (!$this->door->admits($preview)) {
            return new RedirectResponse($this->urls->closed());
        }

        $locale = ShopUrls::locale($request);
        $content = $this->queries->shop($preview);
        $products = $this->catalogue->shop($preview);
        $nextConvention = $this->conventions->upcoming()[0] ?? null;
        $picks = \array_slice(array_values(array_filter($products, static fn (ShopProductView $product): bool => $product->picked)), 0, self::SHOWN);
        $latest = $products;
        usort($latest, static fn (ShopProductView $a, ShopProductView $b): int => strcmp($b->id, $a->id));

        return $this->page->render($request, $preview, $content, [
            'page' => 'home',
            'intro' => $content->intro->in($locale),
            'featured' => LocalizedArtwork::featured($content, $locale),
            'shopUrl' => [] === $products ? null : $this->urls->to('shop_listing', $locale, $preview),
            ...([] === $picks ? [] : ['picks' => $this->props->cards($picks, $locale, $preview)]),
            ...([] === $latest ? [] : ['latest' => $this->props->cards(\array_slice($latest, 0, self::SHOWN), $locale, $preview)]),
            'about' => [
                'title' => $content->aboutTitle->in($locale),
                'text' => $this->markdown->firstParagraph($content->aboutText->in($locale)),
                'url' => $this->urls->to('shop_about', $locale, $preview),
            ],
            ...array_filter([
                'collections' => $this->props->collectionTiles($products, $locale, $preview),
                'categories' => $this->props->categoryPills($products, $locale, $preview),
            ]),
            ...(null === $nextConvention ? [] : ['nextConvention' => LocalizedConvention::of($nextConvention, $locale, $this->markdown)]),
        ], seo: $preview ? [] : $this->seo->of($content, $locale, $request));
    }
}
