<?php

declare(strict_types=1);

namespace App\Sales\Application\ReserveCart;

use App\Catalogue\Domain\ProductRepository;
use App\Sales\Application\CartPricer;
use App\Sales\Application\ReservationQuota;
use App\Sales\Domain\Reservation;
use App\Sales\Domain\ReservationRepository;
use App\Shared\Application\AtomicChange;
use Psr\Clock\ClockInterface;

final readonly class ReserveCartHandler
{
    public function __construct(
        private CartPricer $pricer,
        private ProductRepository $products,
        private ReservationRepository $reservations,
        private ReservationQuota $quota,
        private AtomicChange $atomicChange,
        private ClockInterface $clock,
    ) {
    }

    public function __invoke(ReserveCart $command): ReservedCart
    {
        return $this->atomicChange->apply(fn (): ReservedCart => $this->reserve($command));
    }

    private function reserve(ReserveCart $command): ReservedCart
    {
        $now = $this->clock->now();
        $this->products->lock();
        $this->reservations->purgeExpired($now);

        $quote = $this->pricer->quote($command->lines, null, $command->preview, $command->locale, $command->cart);
        $granted = array_column($quote->lines, 'quantity', 'sku');
        $kept = $this->reservations->ofCart($command->cart);
        $raised = $this->raised($granted, $kept);
        if ($raised > 0) {
            $this->quota->spend($command->client, $raised);
        }

        array_map($this->reservations->remove(...), array_diff_key($kept, $granted));
        $expiries = [];
        foreach ($granted as $sku => $quantity) {
            $reservation = $kept[$sku] ?? Reservation::place($command->cart, (string) $sku, $quantity, $now);
            isset($kept[$sku]) ? $reservation->change($quantity, $now) : $this->reservations->add($reservation);
            $expiries[] = $reservation->expiresAt()->getTimestamp();
        }

        return new ReservedCart($granted, $quote->issues, [] === $expiries ? null : min($expiries) - $now->getTimestamp());
    }

    /**
     * @param array<string, int>         $granted
     * @param array<string, Reservation> $kept
     */
    private function raised(array $granted, array $kept): int
    {
        $raised = 0;
        foreach ($granted as $sku => $quantity) {
            $raised += max(0, $quantity - (isset($kept[$sku]) ? $kept[$sku]->quantity() : 0));
        }

        return $raised;
    }
}
