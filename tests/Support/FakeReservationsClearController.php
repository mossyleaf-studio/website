<?php

declare(strict_types=1);

namespace App\Tests\Support;

use Doctrine\DBAL\Connection;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\Routing\Attribute\Route;

#[AsController]
#[Route('/_fake/reservations', name: 'fake_reservations_clear', methods: ['DELETE'], stateless: true)]
final readonly class FakeReservationsClearController
{
    public function __construct(private Connection $connection)
    {
    }

    public function __invoke(): Response
    {
        $this->connection->executeStatement('DELETE FROM shop_reservation');

        return new Response(status: Response::HTTP_NO_CONTENT);
    }
}
