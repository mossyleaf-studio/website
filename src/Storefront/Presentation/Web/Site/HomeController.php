<?php

declare(strict_types=1);

namespace App\Storefront\Presentation\Web\Site;

use App\Storefront\Application\StorefrontQueries;
use App\Storefront\Presentation\Web\Shop\ShopUrls;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\Routing\Attribute\Route;

#[AsController]
#[Route('/', name: 'home', methods: ['GET'])]
final readonly class HomeController
{
    public function __construct(
        private StorefrontQueries $queries,
        private SitePage $page,
        private ShopUrls $urls,
    ) {
    }

    public function __invoke(Request $request): Response
    {
        if (!$this->queries->shopIsOpen()) {
            return $this->page->render($request, $this->queries->public(), false);
        }

        $response = new RedirectResponse($this->urls->to('shop_home', ShopUrls::preferredLocale($request), false));
        $response->setVary('Accept-Language');

        return $response;
    }
}
