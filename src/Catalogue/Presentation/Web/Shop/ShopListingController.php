<?php

declare(strict_types=1);

namespace App\Catalogue\Presentation\Web\Shop;

use App\Catalogue\Application\CatalogueQueries;
use App\Storefront\Application\StorefrontQueries;
use App\Storefront\Presentation\Web\Shop\ShopDoor;
use App\Storefront\Presentation\Web\Shop\ShopPage;
use App\Storefront\Presentation\Web\Shop\ShopUrls;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\Routing\Attribute\Route;

#[AsController]
#[Route('/{_locale}/shop', name: 'shop_listing', requirements: ['_locale' => 'en|fr'], methods: ['GET'], stateless: true)]
final readonly class ShopListingController
{
    public function __construct(
        private ShopDoor $door,
        private ShopUrls $urls,
        private StorefrontQueries $content,
        private CatalogueQueries $catalogue,
        private CatalogueFilters $filters,
        private ShopPage $page,
    ) {
    }

    public function __invoke(Request $request, bool $preview = false): Response
    {
        if (!$this->door->admits($preview)) {
            return new RedirectResponse($this->urls->closed());
        }

        $data = $this->filters->view($request, $this->catalogue->shop($preview), $preview);

        return $this->page->render($request, $preview, $this->content->shop($preview), ['page' => 'shop', ...$data], $data['title']);
    }
}
