<?php

declare(strict_types=1);

namespace App\Catalogue\Presentation\Mossytrunk;

use App\Catalogue\Application\ReplaceCatalogue\CatalogueReport;
use App\Catalogue\Application\ReplaceCatalogue\ReplaceCatalogueHandler;
use App\Convention\Application\ReplaceEvents\ReplaceEventsHandler;
use App\Shared\Application\AtomicChange;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/integrations/catalogue', name: 'integration_catalogue_replace', methods: ['PUT'], format: 'json', stateless: true)]
final class ReplaceCatalogueController extends AbstractController
{
    public function __invoke(
        #[MapRequestPayload] CataloguePayload $payload,
        AtomicChange $atomicChange,
        ReplaceCatalogueHandler $replaceCatalogue,
        ReplaceEventsHandler $replaceEvents,
    ): JsonResponse {
        $catalogue = $payload->catalogue();
        $events = $payload->events();

        return $this->json($atomicChange->apply(static function () use ($catalogue, $events, $replaceCatalogue, $replaceEvents): CatalogueReport {
            $report = $replaceCatalogue($catalogue);
            if (null !== $events) {
                $replaceEvents($events);
            }

            return $report;
        }));
    }
}
