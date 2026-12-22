<?php

declare(strict_types=1);

namespace App\Domain\Sales;

interface ReservationRepository
{
    public function add(Reservation $reservation): void;

    public function remove(Reservation $reservation): void;

    /** @return array<string, Reservation> */
    public function ofCart(string $cart): array;

    public function purgeExpired(\DateTimeImmutable $now): void;

    public function releaseCart(string $cart): void;

    /** @return list<array{cart: string, sku: string, units: int}> */
    public function held(\DateTimeImmutable $now): array;
}
