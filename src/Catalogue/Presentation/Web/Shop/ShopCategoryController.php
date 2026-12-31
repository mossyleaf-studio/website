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
#[Route('/{_locale}/category/{category}', name: 'shop_category', requirements: ['_locale' => 'en|fr', 'category' => '[a-z0-9-]+'], methods: ['GET'], stateless: true)]
final readonly class ShopCategoryController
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

    public function __invoke(Request $request, string $category, bool $preview = false): Response
    {
        if (!$this->door->admits($preview)) {
            return new RedirectResponse($this->urls->closed());
        }

        $data = $this->filters->view($request, $this->catalogue->shop($preview), $preview, $category, $request->query->all()[CatalogueFilters::COLLECTION] ?? null);

        return $this->page->render($request, $preview, $this->content->shop($preview), ['page' => 'category', ...$data], $data['title']);
    }
}
