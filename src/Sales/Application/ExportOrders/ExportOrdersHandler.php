<?php

declare(strict_types=1);

namespace App\Sales\Application\ExportOrders;

use App\Sales\Application\ExportedOrder;
use App\Sales\Domain\OrderRepository;
use App\Shared\Application\AtomicChange;
use Psr\Clock\ClockInterface;

final readonly class ExportOrdersHandler
{
    public function __construct(
        private OrderRepository $orders,
        private AtomicChange $atomicChange,
        private ClockInterface $clock,
    ) {
    }

    /** @return list<ExportedOrder> */
    public function __invoke(ExportOrders $command): array
    {
        return $this->atomicChange->apply(function (): array {
            $now = $this->clock->now();
            $sold = $this->orders->lockSold();
            foreach ($sold as $order) {
                $order->export($now);
            }

            return array_map(ExportedOrder::of(...), $sold);
        });
    }
}
