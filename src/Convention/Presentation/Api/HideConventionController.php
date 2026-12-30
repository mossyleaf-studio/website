<?php

declare(strict_types=1);

namespace App\Convention\Presentation\Api;

use App\Convention\Application\HideConvention\HideConvention;
use App\Convention\Application\HideConvention\HideConventionHandler;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Routing\Requirement\Requirement;
use Symfony\Component\Uid\Ulid;

#[Route('/api/admin/conventions/{id}/visibility', name: 'api_conventions_hide', requirements: ['id' => Requirement::ULID], methods: ['DELETE'], format: 'json')]
final class HideConventionController extends AbstractController
{
    public function __invoke(Ulid $id, HideConventionHandler $hideConvention): JsonResponse
    {
        return $this->json($hideConvention(new HideConvention($id)));
    }
}
