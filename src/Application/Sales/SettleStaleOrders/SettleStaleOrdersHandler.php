<?php

declare(strict_types=1);

namespace App\Application\Sales\SettleStaleOrders;

use App\Application\AtomicChange;
use App\Application\Sales\ConfirmPayment\ConfirmPayment;
use App\Application\Sales\ConfirmPayment\ConfirmPaymentHandler;
use App\Domain\Sales\Exception\PaymentUnavailable;
use App\Domain\Sales\OrderRepository;
use App\Domain\Sales\OrderStatus;
use Psr\Clock\ClockInterface;
use Symfony\Component\Uid\Ulid;

final readonly class SettleStaleOrdersHandler
{
    public const int MAX_CHECKS = 20;
    public const string KEEP_UNPAID = '-14 days';
    public const string MAX_RUN = '+5 seconds';

    public function __construct(
        private OrderRepository $orders,
        private ConfirmPaymentHandler $confirmPayment,
        private AtomicChange $atomicChange,
        private ClockInterface $clock,
    ) {
    }

    public function __invoke(): void
    {
        $checks = self::MAX_CHECKS;
        $deadline = $this->clock->now()->modify(self::MAX_RUN);
        $unavailable = [];

        $verified = $this->settleStaleHolds($checks, $deadline, $unavailable);
        $this->purgeOldUnpaid($verified, $checks, $deadline, $unavailable);
    }

    /**
     * @param list<bool> $unavailable
     *
     * @return list<string>
     */
    private function settleStaleHolds(int &$checks, \DateTimeImmutable $deadline, array &$unavailable): array
    {
        $verified = [];
        foreach ($this->orders->staleHolds($this->clock->now()) as $order) {
            $paymentId = $order->paymentId();
            if (null === $paymentId) {
                $this->atomicChange->apply(fn () => $this->expire($order->id()));
            } elseif ($this->verify($paymentId, $order->isTest(), $checks, $deadline, $unavailable)) {
                $verified[] = $paymentId;
            }
        }

        return $verified;
    }

    /**
     * @param list<string> $verified
     * @param list<bool>   $unavailable
     */
    private function purgeOldUnpaid(array $verified, int &$checks, \DateTimeImmutable $deadline, array &$unavailable): void
    {
        foreach ($this->orders->unpaidPlacedBefore($this->clock->now()->modify(self::KEEP_UNPAID)) as $order) {
            $paymentId = $order->paymentId();
            if (null !== $paymentId && !\in_array($paymentId, $verified, true) && !$this->verify($paymentId, $order->isTest(), $checks, $deadline, $unavailable)) {
                continue;
            }
            $this->atomicChange->apply(fn () => $this->purge($order->id()));
        }
    }

    /** @param list<bool> $unavailable */
    private function verify(string $paymentId, bool $test, int &$checks, \DateTimeImmutable $deadline, array &$unavailable): bool
    {
        if (\in_array($test, $unavailable, true) || $checks <= 0 || $this->clock->now() >= $deadline) {
            return false;
        }
        --$checks;
        try {
            ($this->confirmPayment)(new ConfirmPayment($paymentId));
        } catch (PaymentUnavailable) {
            $unavailable[] = $test;

            return false;
        }

        return true;
    }

    private function expire(Ulid $id): void
    {
        $order = $this->orders->lock($id);
        if (OrderStatus::Pending === $order->status() && $order->hasTimedOut($this->clock->now())) {
            $order->expire();
        }
    }

    private function purge(Ulid $id): void
    {
        $order = $this->orders->lock($id);
        if (\in_array($order->status(), [OrderStatus::Failed, OrderStatus::Expired], true)) {
            $this->orders->remove($order);
        }
    }
}
