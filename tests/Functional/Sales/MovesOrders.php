<?php

declare(strict_types=1);

namespace App\Tests\Functional\Sales;

use App\Catalogue\Domain\ProductRepository;
use App\Sales\Application\CancelOrder\CancelOrder;
use App\Sales\Application\CancelOrder\CancelOrderHandler;
use App\Sales\Application\ConfirmPayment\ConfirmPaymentHandler;
use App\Sales\Application\DeleteTestOrder\DeleteTestOrder;
use App\Sales\Application\DeleteTestOrder\DeleteTestOrderHandler;
use App\Sales\Application\OrderStock;
use App\Sales\Application\OrderView;
use App\Sales\Application\SettleStaleOrders\SettleStaleOrdersHandler;
use App\Sales\Application\ShipOrder\ShipOrder;
use App\Sales\Application\ShipOrder\ShipOrderHandler;
use App\Sales\Domain\Order;
use App\Sales\Domain\OrderLine;
use App\Sales\Domain\OrderRepository;
use App\Sales\Domain\ReservationRepository;
use App\Shared\Application\AtomicChange;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Clock\ClockInterface;

trait MovesOrders
{
    use PlacesOrders;

    private function ship(string $token, ?string $trackingNumber = null): OrderView
    {
        $container = self::getContainer();

        return new ShipOrderHandler(
            $container->get(OrderRepository::class),
            $container->get(AtomicChange::class),
            $this->mails,
            $container->get(ClockInterface::class),
            $this->logger,
        )(new ShipOrder(self::order($token)->id(), $trackingNumber));
    }

    private function cancel(string $token): OrderView
    {
        $container = self::getContainer();

        return new CancelOrderHandler(
            $container->get(OrderRepository::class),
            self::stock(),
            $container->get(AtomicChange::class),
            $container->get(ClockInterface::class),
        )(new CancelOrder(self::order($token)->id()));
    }

    private function deleteTest(string $token): void
    {
        $container = self::getContainer();

        new DeleteTestOrderHandler(
            $container->get(OrderRepository::class),
            self::stock(),
            $container->get(AtomicChange::class),
            $container->get(ClockInterface::class),
        )(new DeleteTestOrder(self::order($token)->id()));
    }

    private function settle(): void
    {
        $container = self::getContainer();

        new SettleStaleOrdersHandler(
            $container->get(OrderRepository::class),
            $this->confirmPayment(),
            $container->get(AtomicChange::class),
            $container->get(ClockInterface::class),
        )();
    }

    private function confirmPayment(): ConfirmPaymentHandler
    {
        $container = self::getContainer();

        return new ConfirmPaymentHandler(
            $this->gateway,
            $container->get(OrderRepository::class),
            $container->get(ProductRepository::class),
            $container->get(ReservationRepository::class),
            $container->get(AtomicChange::class),
            $this->mails,
            $container->get(ClockInterface::class),
            $this->logger,
        );
    }

    private static function stock(): OrderStock
    {
        return new OrderStock(self::getContainer()->get(ProductRepository::class));
    }

    private function paidOrder(int $checkout, bool $preview = false): string
    {
        $placed = $this->placeOrder([['STI-MOTH', 2]], 1250, preview: $preview);
        $this->gateway->pay('checkout-'.$checkout);
        $this->confirm('checkout-'.$checkout);
        $this->mails->sent = [];

        return $placed->token;
    }

    private static function exists(string $token): bool
    {
        $entityManager = self::getContainer()->get(EntityManagerInterface::class);
        $entityManager->clear();

        return null !== self::getContainer()->get(OrderRepository::class)->withToken($token);
    }

    private static function lineCount(): int
    {
        $count = self::getContainer()->get(EntityManagerInterface::class)->createQuery('SELECT COUNT(l.id) FROM '.OrderLine::class.' l')->getSingleScalarResult();
        self::assertIsInt($count);

        return $count;
    }

    private static function fresh(string $token): Order
    {
        return self::order($token, fresh: true);
    }
}
