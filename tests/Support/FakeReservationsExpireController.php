<?php

declare(strict_types=1);

namespace App\Tests\Support;

use Doctrine\DBAL\Connection;
use Doctrine\DBAL\Types\Types;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\Routing\Attribute\Route;

#[AsController]
#[Route('/_fake/reservations/expire', name: 'fake_reservations_expire', methods: ['POST'], stateless: true)]
final readonly class FakeReservationsExpireController
{
    public function __construct(private Connection $connection)
    {
    }

    public function __invoke(): Response
    {
        $this->connection->executeStatement('UPDATE shop_reservation SET expires_at = ?', [new \DateTimeImmutable('-1 hour')], [Types::DATETIME_IMMUTABLE]);

        return new Response(status: Response::HTTP_NO_CONTENT);
    }
}
