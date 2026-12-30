<?php

declare(strict_types=1);

namespace App\Content\Presentation\Api;

use App\Content\Application\ContentQueries;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/admin/texts', name: 'api_texts_show', methods: ['GET'], format: 'json')]
final class ShowTextsController extends AbstractController
{
    public function __invoke(ContentQueries $queries): JsonResponse
    {
        return $this->json($queries->texts());
    }
}
