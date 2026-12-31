<?php

declare(strict_types=1);

namespace App\Catalogue\Presentation\Api;

use App\Catalogue\Application\DescribeProduct\DescribeProduct;
use App\Catalogue\Application\DescribeProduct\DescribeProductHandler;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Routing\Requirement\Requirement;
use Symfony\Component\Uid\Ulid;

#[Route('/api/admin/products/{id}', name: 'api_products_describe', requirements: ['id' => Requirement::ULID], methods: ['PUT'], format: 'json')]
final class DescribeProductController extends AbstractController
{
    public function __invoke(Ulid $id, #[MapRequestPayload] ProductPayload $payload, DescribeProductHandler $describeProduct, AdminProducts $products): JsonResponse
    {
        return $this->json($products->one($describeProduct(new DescribeProduct($id, $payload->title, $payload->titleFr, $payload->description, $payload->descriptionFr, $payload->slug, $payload->facts, $payload->factsFr))));
    }
}
