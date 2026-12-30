<?php

declare(strict_types=1);

namespace App\Sales\Application\PlaceOrder;

use App\Catalogue\Domain\ProductRepository;
use App\Sales\Application\CartPricer;
use App\Sales\Application\OrderUrls;
use App\Sales\Application\PaymentGateway;
use App\Sales\Application\QuoteLine;
use App\Sales\Domain\Country;
use App\Sales\Domain\Exception\CartOutdated;
use App\Sales\Domain\Exception\EmptyCart;
use App\Sales\Domain\Exception\OrderAwaitingPayment;
use App\Sales\Domain\Exception\PaymentUnavailable;
use App\Sales\Domain\Order;
use App\Sales\Domain\OrderReference;
use App\Sales\Domain\OrderRepository;
use App\Sales\Domain\Zone;
use App\Shared\Application\AtomicChange;
use Psr\Clock\ClockInterface;

final readonly class PlaceOrderHandler
{
    public function __construct(
        private CartPricer $pricer,
        private ProductRepository $products,
        private OrderRepository $orders,
        private AtomicChange $atomicChange,
        private PaymentGateway $gateway,
        private OrderUrls $urls,
        private ClockInterface $clock,
    ) {
    }

    public function __invoke(PlaceOrder $command): PlacedOrder
    {
        if ([] === $command->lines) {
            throw new EmptyCart();
        }

        $order = $this->atomicChange->apply(fn (): Order => $this->hold($command));

        try {
            $checkout = $this->gateway->open(
                $order->reference(),
                $order->total(),
                ($order->isTest() ? 'TEST ' : '').'mossyleaf.studio order '.$order->reference(),
                $this->urls->webhook(),
                $this->urls->statusPage($order->token(), $order->locale(), $order->isTest()),
                $order->createdAt()->modify(Order::PAYMENT_WINDOW),
                $order->isTest(),
            );
        } catch (\Throwable) {
            $this->atomicChange->apply(static fn () => $order->fail());

            throw new PaymentUnavailable();
        }

        $this->atomicChange->apply(static fn () => $order->openPayment($checkout->id, $checkout->url));

        return new PlacedOrder($order->reference(), $order->token(), $checkout->url);
    }

    private function hold(PlaceOrder $command): Order
    {
        $this->products->lock();

        $quote = $this->pricer->quote($command->lines, $command->country, $command->preview, $command->locale, $command->cart, true);
        if ([] !== $quote->issues) {
            throw $this->onlyItsOwnOrdersExplain($command) ? new OrderAwaitingPayment() : new CartOutdated();
        }
        if (!$quote->deliverable || null === $quote->shipping || $quote->total !== $command->expectedTotal) {
            throw new CartOutdated();
        }

        $order = Order::place(
            OrderReference::unused($this->orders->hasReference(...)),
            $command->preview,
            $command->locale,
            $command->delivery,
            Country::of($command->country),
            Zone::from($quote->shipping->zone),
            array_map(static fn (QuoteLine $line): array => [
                'productId' => $line->productId,
                'sku' => $line->sku,
                'name' => $line->name,
                'title' => $line->title,
                'variant' => $line->variant,
                'unitPrice' => $line->unitPrice,
                'quantity' => $line->quantity,
            ], $quote->lines),
            $quote->shipping->price,
            $this->clock->now(),
            $command->cart,
        );
        $this->orders->add($order);

        return $order;
    }

    private function onlyItsOwnOrdersExplain(PlaceOrder $command): bool
    {
        return null !== $command->cart && [] === $this->pricer->quote($command->lines, $command->country, $command->preview, $command->locale, $command->cart)->issues;
    }
}
