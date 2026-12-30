<?php

declare(strict_types=1);

namespace App\Content\Presentation\Api;

use App\Content\Application\ContentQueries;
use App\Storefront\Presentation\Web\Shop\ShopUrls;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/admin/publication', name: 'api_publication_show', methods: ['GET'], format: 'json')]
final class ShowPublicationController extends AbstractController
{
    public function __invoke(ContentQueries $queries, ShopUrls $urls): JsonResponse
    {
        return $this->json(AdminPublication::of($queries->publication(), $urls));
    }
}
