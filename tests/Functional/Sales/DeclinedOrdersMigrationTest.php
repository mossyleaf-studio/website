<?php

declare(strict_types=1);

namespace App\Tests\Functional\Sales;

use App\Application\Sales\PaymentState;
use App\Domain\Sales\OrderStatus;
use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;
use Doctrine\Migrations\Query\Query;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Log\NullLogger;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

final class DeclinedOrdersMigrationTest extends WebTestCase
{
    use PlacesOrders;

    protected function setUp(): void
    {
        $this->doubles();
    }

    public function testADeclinedOrderPastItsTimeExpiresAndOneStillInTimeStaysDeclined(): void
    {
        self::stockTheShop();
        self::push(self::shopProducts(8));
        $late = $this->placeOrder([['STI-MOTH', 1]], 950);
        $this->gateway->script('checkout-1', PaymentState::Failed);
        $this->confirm('checkout-1');
        $inTime = $this->placeOrder([['STI-MOTH', 1]], 950);
        $this->gateway->script('checkout-2', PaymentState::Failed);
        $this->confirm('checkout-2');
        $connection = self::getContainer()->get(EntityManagerInterface::class)->getConnection();
        $connection->executeStatement("UPDATE shop_order SET expires_at = expires_at - INTERVAL '2 hours' WHERE token = ?", [$late->token]);

        $file = \dirname(__DIR__, 3).'/migrations/Version20261211122149.php';
        require_once $file;
        $class = 'DoctrineMigrations\\'.basename($file, '.php');
        /** @var AbstractMigration $migration */
        $migration = new $class($connection, new NullLogger());
        $migration->up(new Schema());
        $update = array_find($migration->getSql(), static fn (Query $query): bool => str_starts_with($query->getStatement(), 'UPDATE'));
        self::assertNotNull($update);
        $connection->executeStatement($update->getStatement());

        self::assertSame(OrderStatus::Expired, self::order($late->token, fresh: true)->status());
        self::assertSame(OrderStatus::Failed, self::order($inTime->token, fresh: true)->status());
    }
}
