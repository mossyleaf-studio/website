<?php

declare(strict_types=1);

namespace App\Convention\Presentation\Web\Shop;

use App\Convention\Application\ConventionQueries;
use App\Shared\Application\Markdown;
use App\Storefront\Application\StorefrontQueries;
use App\Storefront\Presentation\Web\Shop\ShopDoor;
use App\Storefront\Presentation\Web\Shop\ShopPage;
use App\Storefront\Presentation\Web\Shop\ShopUrls;
use App\Storefront\Presentation\Web\Shop\SiteLabels;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\Routing\Attribute\Route;

#[AsController]
#[Route('/{_locale}/conventions', name: 'shop_conventions', requirements: ['_locale' => 'en|fr'], methods: ['GET'], stateless: true)]
final readonly class ConventionsPageController
{
    public function __construct(
        private ShopDoor $door,
        private ShopUrls $urls,
        private StorefrontQueries $queries,
        private ConventionQueries $conventions,
        private ShopPage $page,
        private SiteLabels $labels,
        private Markdown $markdown,
    ) {
    }

    public function __invoke(Request $request, bool $preview = false): Response
    {
        if (!$this->door->admits($preview)) {
            return new RedirectResponse($this->urls->closed());
        }

        $locale = ShopUrls::locale($request);
        $title = $this->labels->label($locale->value, 'conventions.title');

        return $this->page->render($request, $preview, $this->queries->shop($preview), [
            'page' => 'conventions',
            'title' => $title,
            'conventions' => LocalizedConvention::list($this->conventions->upcoming(), $locale, $this->markdown),
        ], $title);
    }
}
