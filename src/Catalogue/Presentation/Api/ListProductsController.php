<?php

declare(strict_types=1);

namespace App\Catalogue\Presentation\Api;

use App\Catalogue\Application\CatalogueQueries;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/admin/products', name: 'api_products_list', methods: ['GET'], format: 'json')]
final class ListProductsController extends AbstractController
{
    public function __invoke(CatalogueQueries $queries, AdminProducts $products): JsonResponse
    {
        return $this->json($products->all($queries->products()));
    }
}
