<?php

declare(strict_types=1);

namespace App\Sales\Infrastructure\Persistence\Doctrine;

use App\Sales\Domain\Order;
use App\Sales\Domain\OrderLine;
use App\Sales\Domain\OrderRepository;
use App\Sales\Domain\OrderStatus;
use App\Shared\Domain\Exception\NotFound;
use Doctrine\DBAL\LockMode;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\EntityManagerInterface;
use Doctrine\ORM\Query;
use Symfony\Bridge\Doctrine\Types\UlidType;
use Symfony\Component\Uid\Ulid;

final readonly class DoctrineOrderRepository implements OrderRepository
{
    private const string HOLDING = 'o.status = :pending OR (o.status = :failed AND o.paymentId IS NOT NULL)';

    public function __construct(private EntityManagerInterface $entityManager)
    {
    }

    public function add(Order $order): void
    {
        $this->entityManager->persist($order);
    }

    public function hasReference(string $reference): bool
    {
        return null !== $this->entityManager->getRepository(Order::class)->findOneBy(['reference' => $reference]);
    }

    public function withToken(string $token): ?Order
    {
        return $this->entityManager->getRepository(Order::class)->findOneBy(['token' => $token]);
    }

    public function withPaymentId(string $paymentId): ?Order
    {
        return $this->entityManager->getRepository(Order::class)->findOneBy(['paymentId' => $paymentId]);
    }

    public function lockWithPaymentId(string $paymentId): ?Order
    {
        $order = $this->entityManager
            ->createQuery('SELECT o FROM '.Order::class.' o WHERE o.paymentId = :id')
            ->setParameter('id', $paymentId)
            ->setLockMode(LockMode::PESSIMISTIC_WRITE)
            ->setHint(Query::HINT_REFRESH, true)
            ->getOneOrNullResult();

        return $order instanceof Order ? $order : null;
    }

    public function heldUnits(): array
    {
        /** @var list<array{cart: ?string, sku: string, units: int|string}> $rows */
        $rows = $this->entityManager
            ->createQuery('SELECT o.cart AS cart, l.sku AS sku, SUM(l.quantity) AS units FROM '.OrderLine::class.' l JOIN l.order o WHERE '.self::HOLDING.' GROUP BY o.cart, l.sku')
            ->setParameter('pending', OrderStatus::Pending->value)
            ->setParameter('failed', OrderStatus::Failed->value)
            ->getArrayResult();

        return array_map(static fn (array $row): array => ['cart' => $row['cart'], 'sku' => $row['sku'], 'units' => (int) $row['units']], $rows);
    }

    public function testOrdersHoldingUnits(): int
    {
        return (int) $this->entityManager
            ->createQuery('SELECT COUNT(o.id) FROM '.Order::class.' o WHERE o.test = true AND (o.status IN (:sold) OR ('.self::HOLDING.'))')
            ->setParameter('sold', [OrderStatus::Paid->value, OrderStatus::Shipped->value])
            ->setParameter('pending', OrderStatus::Pending->value)
            ->setParameter('failed', OrderStatus::Failed->value)
            ->getSingleScalarResult();
    }

    public function get(Ulid $id): Order
    {
        return $this->entityManager->find(Order::class, $id) ?? throw new NotFound('order', (string) $id);
    }

    public function lock(Ulid $id): Order
    {
        $order = $this->entityManager
            ->createQuery('SELECT o FROM '.Order::class.' o WHERE o.id = :id')
            ->setParameter('id', $id, UlidType::NAME)
            ->setLockMode(LockMode::PESSIMISTIC_WRITE)
            ->setHint(Query::HINT_REFRESH, true)
            ->getOneOrNullResult();

        return $order instanceof Order ? $order : throw new NotFound('order', (string) $id);
    }

    public function newestFirst(): array
    {
        /** @var list<Order> $orders */
        $orders = $this->entityManager
            ->createQuery('SELECT o, l FROM '.Order::class.' o LEFT JOIN o.lines l ORDER BY o.createdAt DESC, o.id DESC, l.position ASC')
            ->getResult();

        return $orders;
    }

    public function staleHolds(\DateTimeImmutable $now): array
    {
        /** @var list<Order> $orders */
        $orders = $this->entityManager
            ->createQuery('SELECT o FROM '.Order::class.' o WHERE ('.self::HOLDING.') AND o.expiresAt <= :now ORDER BY o.createdAt ASC, o.id ASC')
            ->setParameter('pending', OrderStatus::Pending->value)
            ->setParameter('failed', OrderStatus::Failed->value)
            ->setParameter('now', $now, Types::DATETIME_IMMUTABLE)
            ->getResult();

        return $orders;
    }

    public function unpaidPlacedBefore(\DateTimeImmutable $before): array
    {
        /** @var list<Order> $orders */
        $orders = $this->entityManager
            ->createQuery('SELECT o FROM '.Order::class.' o WHERE o.status IN (:unpaid) AND o.createdAt < :before ORDER BY o.createdAt ASC, o.id ASC')
            ->setParameter('unpaid', [OrderStatus::Failed->value, OrderStatus::Expired->value])
            ->setParameter('before', $before, Types::DATETIME_IMMUTABLE)
            ->getResult();

        return $orders;
    }

    public function remove(Order $order): void
    {
        $this->entityManager->remove($order);
    }

    public function lockSold(): array
    {
        /** @var list<Order> $orders */
        $orders = $this->entityManager
            ->createQuery('SELECT o, l FROM '.Order::class.' o JOIN o.lines l WHERE o.status IN (:sold) AND o.test = false ORDER BY o.createdAt ASC, o.id ASC, l.position ASC')
            ->setParameter('sold', [OrderStatus::Paid->value, OrderStatus::Shipped->value, OrderStatus::Cancelled->value])
            ->setLockMode(LockMode::PESSIMISTIC_WRITE)
            ->setHint(Query::HINT_REFRESH, true)
            ->getResult();

        return $orders;
    }

    public function uncountedLines(array $leftOut): array
    {
        /** @var list<OrderLine> $lines */
        $lines = $this->entityManager
            ->createQuery('SELECT l, o FROM '.OrderLine::class.' l JOIN l.order o WHERE o.status IN (:holding) AND (o.exportedAt IS NULL OR o.reference IN (:leftOut)) ORDER BY o.createdAt ASC, o.id ASC, l.position ASC')
            ->setParameter('holding', [OrderStatus::Paid->value, OrderStatus::Shipped->value])
            ->setParameter('leftOut', $leftOut)
            ->setHint(Query::HINT_REFRESH, true)
            ->getResult();

        return $lines;
    }
}
