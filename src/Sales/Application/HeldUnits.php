<?php

declare(strict_types=1);

namespace App\Sales\Application;

use App\Catalogue\Application\HeldStock;
use App\Sales\Domain\OrderRepository;
use App\Sales\Domain\ReservationRepository;
use Psr\Clock\ClockInterface;

final readonly class HeldUnits implements HeldStock
{
    public function __construct(
        private OrderRepository $orders,
        private ReservationRepository $reservations,
        private ClockInterface $clock,
    ) {
    }

    /** @return array<string, int> */
    public function byOthers(?string $cart): array
    {
        $held = [];
        $perCart = [];
        foreach ($this->orders->heldUnits() as $row) {
            if (null === $row['cart']) {
                $held[$row['sku']] = ($held[$row['sku']] ?? 0) + $row['units'];
            } elseif ($row['cart'] !== $cart) {
                $perCart[$row['cart']][$row['sku']] = $row['units'];
            }
        }
        foreach ($this->reservations->held($this->clock->now()) as $row) {
            if ($row['cart'] !== $cart) {
                $perCart[$row['cart']][$row['sku']] = max($perCart[$row['cart']][$row['sku']] ?? 0, $row['units']);
            }
        }
        foreach ($perCart as $skus) {
            foreach ($skus as $sku => $units) {
                $held[$sku] = ($held[$sku] ?? 0) + $units;
            }
        }

        return $held;
    }

    /** @return array<string, int> */
    public function byOrdersOf(string $cart): array
    {
        $held = [];
        foreach ($this->orders->heldUnits() as $row) {
            if ($row['cart'] === $cart) {
                $held[$row['sku']] = $row['units'];
            }
        }

        return $held;
    }
}
