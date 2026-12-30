<?php

declare(strict_types=1);

namespace App\Sales\Application;

use App\Sales\Domain\Order;
use App\Sales\Domain\OrderRepository;
use App\Sales\Domain\OrderStatus;
use Psr\Clock\ClockInterface;

final readonly class OrderQueries
{
    public function __construct(
        private OrderRepository $orders,
        private ClockInterface $clock,
    ) {
    }

    public function status(string $token): ?OrderStatusView
    {
        $order = $this->withToken($token);

        return null === $order ? null : OrderStatusView::of($order, $this->clock->now());
    }

    public function paymentToVerify(string $token): ?string
    {
        $order = $this->withToken($token);

        if (null === $order) {
            return null;
        }
        $status = $order->status();

        return OrderStatus::Pending === $status || (OrderStatus::Failed === $status && $order->expiresAt() > $this->clock->now()) ? $order->paymentId() : null;
    }

    /** @return list<OrderView> */
    public function orders(): array
    {
        return array_map(OrderView::of(...), $this->orders->newestFirst());
    }

    private function withToken(string $token): ?Order
    {
        return Order::TOKEN_LENGTH === \strlen($token) ? $this->orders->withToken($token) : null;
    }
}
