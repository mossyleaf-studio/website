<?php

declare(strict_types=1);

namespace App\Sales\Presentation\Api\Shop;

use App\Sales\Application\PaymentGateway;
use App\Storefront\Presentation\Web\Shop\ShopUrls;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\HttpKernel\KernelEvents;

#[AsEventListener(event: KernelEvents::REQUEST, priority: 0)]
final readonly class CheckoutGatewayDoor
{
    public function __construct(private PaymentGateway $gateway)
    {
    }

    public function __invoke(RequestEvent $event): void
    {
        $request = $event->getRequest();
        if ('api_shop_orders_place' === ShopUrls::route($request) && !$this->gateway->isReady($request->attributes->getBoolean('preview'))) {
            throw new NotFoundHttpException();
        }
    }
}
