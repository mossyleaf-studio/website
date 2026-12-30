<?php

declare(strict_types=1);

namespace App\Sales\Presentation\Api\Shop;

use App\Sales\Application\QuoteIssue;
use App\Sales\Application\ReserveCart\ReserveCart;
use App\Sales\Application\ReserveCart\ReserveCartHandler;
use App\Sales\Domain\Exception\ReservationQuotaSpent;
use App\Shared\Presentation\Api\ProblemResponse;
use App\Storefront\Presentation\Web\Shop\ShopUrls;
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
#[Route('/api/shop/{_locale}/reservation', name: 'api_shop_reservation', requirements: ['_locale' => 'en|fr'], methods: ['POST'], format: 'json', stateless: true)]
final readonly class ReserveCartController
{
    public function __construct(
        private ReserveCartHandler $reserveCart,
        #[Target('reservation')]
        private RateLimiterFactoryInterface $limiter,
        private TranslatorInterface $translator,
    ) {
    }

    public function __invoke(Request $request, #[MapRequestPayload] ReservationPayload $payload, bool $preview = false): Response
    {
        $client = (string) $request->getClientIp();
        $limit = $this->limiter->create($client)->consume();
        if (!$limit->isAccepted()) {
            return $this->tooMany($limit->getRetryAfter()->getTimestamp() - time());
        }

        try {
            $reserved = ($this->reserveCart)(new ReserveCart($payload->cart, $payload->lines(), $preview, ShopUrls::locale($request), $client));
        } catch (ReservationQuotaSpent $spent) {
            return $this->tooMany($spent->retryAfter);
        }

        return new JsonResponse([
            'lines' => array_map(static fn (int|string $sku, int $quantity): array => ['sku' => (string) $sku, 'quantity' => $quantity], array_keys($reserved->lines), $reserved->lines),
            'issues' => array_map(static fn (QuoteIssue $issue): array => ['type' => $issue->type, 'sku' => $issue->sku, 'title' => $issue->title], $reserved->issues),
            'expiresIn' => $reserved->expiresIn,
        ]);
    }

    private function tooMany(int $retryAfter): Response
    {
        $response = new ProblemResponse($this->translator->trans('problem.too_many_requests.title'), Response::HTTP_TOO_MANY_REQUESTS, $this->translator->trans('problem.too_many_requests.detail'), 'problem.too_many_requests');
        $response->headers->set('Retry-After', (string) max(1, $retryAfter));

        return $response;
    }
}
