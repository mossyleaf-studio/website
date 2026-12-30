<?php

declare(strict_types=1);

namespace App\Sales\Infrastructure\Persistence\Doctrine;

use App\Sales\Domain\Reservation;
use App\Sales\Domain\ReservationRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\EntityManagerInterface;

final readonly class DoctrineReservationRepository implements ReservationRepository
{
    public function __construct(private EntityManagerInterface $entityManager)
    {
    }

    public function add(Reservation $reservation): void
    {
        $this->entityManager->persist($reservation);
    }

    public function remove(Reservation $reservation): void
    {
        $this->entityManager->remove($reservation);
    }

    public function ofCart(string $cart): array
    {
        $reservations = [];
        foreach ($this->entityManager->getRepository(Reservation::class)->findBy(['cart' => $cart]) as $reservation) {
            $reservations[$reservation->sku()] = $reservation;
        }

        return $reservations;
    }

    public function purgeExpired(\DateTimeImmutable $now): void
    {
        $this->entityManager
            ->createQuery('DELETE FROM '.Reservation::class.' r WHERE r.expiresAt <= :now')
            ->setParameter('now', $now, Types::DATETIME_IMMUTABLE)
            ->execute();
    }

    public function releaseCart(string $cart): void
    {
        $this->entityManager
            ->createQuery('DELETE FROM '.Reservation::class.' r WHERE r.cart = :cart')
            ->setParameter('cart', $cart)
            ->execute();
    }

    public function held(\DateTimeImmutable $now): array
    {
        /** @var list<array{cart: string, sku: string, units: int}> $rows */
        $rows = $this->entityManager
            ->createQuery('SELECT r.cart AS cart, r.sku AS sku, r.quantity AS units FROM '.Reservation::class.' r WHERE r.expiresAt > :now')
            ->setParameter('now', $now, Types::DATETIME_IMMUTABLE)
            ->getArrayResult();

        return $rows;
    }
}
