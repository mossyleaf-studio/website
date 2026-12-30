<?php

declare(strict_types=1);

namespace App\Storefront\Presentation\Web\Site;

use App\Content\Application\ContentQueries;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\Routing\Attribute\Route;

#[AsController]
#[Route('/beta/note/', name: 'beta_note', methods: ['GET'])]
final readonly class BetaNoteController
{
    public function __construct(
        private ContentQueries $queries,
        private SitePage $page,
    ) {
    }

    public function __invoke(Request $request): Response
    {
        return $this->page->render($request, $this->queries->draft(), true);
    }
}
