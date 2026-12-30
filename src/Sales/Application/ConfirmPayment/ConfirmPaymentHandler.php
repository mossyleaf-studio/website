<?php

declare(strict_types=1);

namespace App\Sales\Application\ConfirmPayment;

use App\Catalogue\Domain\ProductRepository;
use App\Sales\Application\CheckoutState;
use App\Sales\Application\OrderMails;
use App\Sales\Application\PaymentGateway;
use App\Sales\Application\PaymentState;
use App\Sales\Domain\Order;
use App\Sales\Domain\OrderLine;
use App\Sales\Domain\OrderRepository;
use App\Sales\Domain\OrderStatus;
use App\Sales\Domain\ReservationRepository;
use App\Shared\Application\AtomicChange;
use Psr\Clock\ClockInterface;
use Psr\Log\LoggerInterface;

final readonly class ConfirmPaymentHandler
{
    public function __construct(
        private PaymentGateway $gateway,
        private OrderRepository $orders,
        private ProductRepository $products,
        private ReservationRepository $reservations,
        private AtomicChange $atomicChange,
        private OrderMails $mails,
        private ClockInterface $clock,
        private LoggerInterface $logger,
    ) {
    }

    public function __invoke(ConfirmPayment $command): void
    {
        $order = $this->orders->withPaymentId($command->paymentId);
        if (true !== $order?->status()->allows(OrderStatus::Paid)) {
            return;
        }

        $checkout = $this->gateway->find($command->paymentId, $order->isTest());
        $paid = $this->atomicChange->apply(fn (): ?Order => $this->settle($command->paymentId, $checkout));
        if (null === $paid) {
            return;
        }

        $this->send('confirm', fn () => $this->mails->confirm($paid), $paid);
        $this->send('notify', fn () => $this->mails->notify($paid), $paid);
    }

    /** @param callable(): void $send */
    private function send(string $mail, callable $send, Order $order): void
    {
        try {
            $send();
        } catch (\Throwable $failure) {
            $this->logger->error('The {mail} mail of an order could not be sent.', ['mail' => $mail, 'reference' => $order->reference(), 'failure' => $failure::class]);
        }
    }

    private function settle(string $paymentId, CheckoutState $checkout): ?Order
    {
        $order = $this->orders->lockWithPaymentId($paymentId);
        if (null === $order) {
            return null;
        }

        if ($checkout->pays($order)) {
            if (!$order->status()->allows(OrderStatus::Paid)) {
                return null;
            }
            $this->products->lock();
            $this->take($order);
            null === $order->cart() || $this->reservations->releaseCart($order->cart());
            $order->pay($checkout->transactionCode, $this->clock->now());

            return $order;
        }

        $this->settleUnpaid($order, $checkout);

        return null;
    }

    private function settleUnpaid(Order $order, CheckoutState $checkout): void
    {
        if (PaymentState::Paid === $checkout->state) {
            $this->logger->warning('A paid checkout does not match its order.', ['reference' => $order->reference()]);
        }
        if (!$order->isHeld()) {
            return;
        }

        match (true) {
            PaymentState::Expired === $checkout->state, $order->hasTimedOut($this->clock->now()) => $order->expire(),
            PaymentState::Failed === $checkout->state && OrderStatus::Pending === $order->status() => $order->fail(),
            default => null,
        };
    }

    private function take(Order $order): void
    {
        $variants = [];
        foreach ($this->products->variantsWithSkus(array_map(static fn (OrderLine $line): string => $line->sku(), $order->lines())) as $variant) {
            $variants[$variant->sku()] = $variant;
        }
        foreach ($order->lines() as $line) {
            $line->take(($variants[$line->sku()] ?? null)?->take($line->quantity()) ?? 0);
        }
    }
}
