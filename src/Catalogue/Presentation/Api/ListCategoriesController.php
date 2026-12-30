<?php

declare(strict_types=1);

namespace App\Catalogue\Presentation\Api;

use App\Catalogue\Application\CatalogueQueries;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/admin/categories', name: 'api_categories_list', methods: ['GET'], format: 'json')]
final class ListCategoriesController extends AbstractController
{
    public function __invoke(CatalogueQueries $queries): JsonResponse
    {
        return $this->json($queries->categories());
    }
}
