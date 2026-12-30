<?php

declare(strict_types=1);

namespace App\Sales\Presentation\Api\Shop;

use App\Sales\Application\AddressBook;
use App\Shared\Presentation\Api\ProblemResponse;
use Symfony\Component\DependencyInjection\Attribute\Target;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Contracts\Translation\TranslatorInterface;

#[AsController]
#[Route('/api/shop/{_locale}/addresses', name: 'api_shop_addresses', requirements: ['_locale' => 'en|fr'], methods: ['POST'], format: 'json', stateless: true)]
final readonly class SuggestAddressesController
{
    public function __construct(
        private AddressBook $addresses,
        #[Target('addresses')]
        private RateLimiterFactoryInterface $limiter,
        private TranslatorInterface $translator,
    ) {
    }

    public function __invoke(Request $request, #[MapRequestPayload] AddressPayload $payload): Response
    {
        $limit = $this->limiter->create($request->getClientIp())->consume();
        if (!$limit->isAccepted()) {
            $response = new ProblemResponse($this->translator->trans('problem.too_many_requests.title'), Response::HTTP_TOO_MANY_REQUESTS, $this->translator->trans('problem.too_many_requests.detail'), 'problem.too_many_requests');
            $response->headers->set('Retry-After', (string) max(1, $limit->getRetryAfter()->getTimestamp() - time()));

            return $response;
        }

        $suggestions = $this->addresses->search($payload->query);

        return null === $suggestions ? new Response(status: Response::HTTP_NO_CONTENT) : new JsonResponse(['suggestions' => $suggestions]);
    }
}
