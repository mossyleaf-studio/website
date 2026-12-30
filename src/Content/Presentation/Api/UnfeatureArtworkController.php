<?php

declare(strict_types=1);

namespace App\Content\Presentation\Api;

use App\Content\Application\UnfeatureArtwork\UnfeatureArtwork;
use App\Content\Application\UnfeatureArtwork\UnfeatureArtworkHandler;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Routing\Requirement\Requirement;
use Symfony\Component\Uid\Ulid;

#[Route('/api/admin/artworks/{id}/featured', name: 'api_artworks_unfeature', requirements: ['id' => Requirement::ULID], methods: ['DELETE'], format: 'json')]
final class UnfeatureArtworkController extends AbstractController
{
    public function __invoke(Ulid $id, UnfeatureArtworkHandler $unfeatureArtwork): JsonResponse
    {
        return $this->json($unfeatureArtwork(new UnfeatureArtwork($id)));
    }
}
