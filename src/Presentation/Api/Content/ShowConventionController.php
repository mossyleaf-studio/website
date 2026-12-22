<?php

declare(strict_types=1);

namespace App\Presentation\Api\Content;

use App\Application\Content\ShowConvention\ShowConvention;
use App\Application\Content\ShowConvention\ShowConventionHandler;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Routing\Requirement\Requirement;
use Symfony\Component\Uid\Ulid;

#[Route('/api/admin/conventions/{id}/visibility', name: 'api_conventions_show', requirements: ['id' => Requirement::ULID], methods: ['PUT'], format: 'json')]
final class ShowConventionController extends AbstractController
{
    public function __invoke(Ulid $id, ShowConventionHandler $showConvention): JsonResponse
    {
        return $this->json($showConvention(new ShowConvention($id)));
    }
}
