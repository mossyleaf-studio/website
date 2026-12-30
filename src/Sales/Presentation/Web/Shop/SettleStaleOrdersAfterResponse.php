<?php

declare(strict_types=1);

namespace App\Sales\Presentation\Web\Shop;

use App\Sales\Application\SettleStaleOrders\SettleStaleOrdersHandler;
use App\Storefront\Presentation\Api\Shop\ShopApiDoor;
use App\Storefront\Presentation\Web\Shop\ShopUrls;
use Psr\Log\LoggerInterface;
use Symfony\Component\DependencyInjection\Attribute\Target;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpKernel\Event\TerminateEvent;
use Symfony\Component\HttpKernel\KernelEvents;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;

#[AsEventListener(event: KernelEvents::TERMINATE)]
final readonly class SettleStaleOrdersAfterResponse
{
    private const string KEY = 'site';

    public function __construct(
        private SettleStaleOrdersHandler $settle,
        #[Target('settle')]
        private RateLimiterFactoryInterface $limiter,
        private LoggerInterface $logger,
    ) {
    }

    public function __invoke(TerminateEvent $event): void
    {
        $request = $event->getRequest();
        if (!ShopUrls::isShop($request) && !ShopApiDoor::isShopApi($request)) {
            return;
        }
        if (!$this->limiter->create(self::KEY)->consume()->isAccepted()) {
            return;
        }

        try {
            ($this->settle)();
        } catch (\Throwable $failure) {
            $this->logger->error('Stale orders could not be settled.', ['failure' => $failure::class]);
        }
    }
}
