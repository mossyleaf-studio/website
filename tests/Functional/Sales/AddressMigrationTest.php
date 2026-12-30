<?php

declare(strict_types=1);

namespace App\Tests\Functional\Sales;

use App\Tests\Functional\Catalogue\PushesCatalogue;
use Doctrine\DBAL\Connection;
use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;
use Psr\Log\NullLogger;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

final class AddressMigrationTest extends WebTestCase
{
    use PushesCatalogue;

    public function testEveryCategoryAndCollectionKeepsTheAddressItHadBeforeTheyWereStored(): void
    {
        self::createClient();
        self::push([
            self::product(1, 'Pens & Inks', 'Nib', 900, collection: self::collection(1, 'Forêt d’été')),
            self::product(2, 'Prints', 'Fox', 900, collection: self::collection(2, 'forêt d’été!')),
            self::product(3, 'prints!', 'Owl', 900),
            self::product(4, '—', 'Moth', 900),
        ]);
        $connection = self::getContainer()->get(Connection::class);

        self::migrate($connection, 'down');
        self::migrate($connection, 'up');

        $categories = $connection->fetchAllKeyValue('SELECT name, slug FROM category');
        $collections = $connection->fetchAllKeyValue('SELECT name, slug FROM collection');
        self::assertSame(['pens-inks', 'prints'], [$categories['Pens & Inks'], $categories['Prints']]);
        self::assertSame('foret-d-ete', $collections['Forêt d’été']);
        foreach ([$categories['prints!'], $categories['—'], $collections['forêt d’été!']] as $fallback) {
            self::assertIsString($fallback);
            self::assertMatchesRegularExpression('/^[0-9a-hjkmnp-tv-z]{26}$/', $fallback);
        }
    }

    private static function migrate(Connection $connection, string $direction): void
    {
        $file = \dirname(__DIR__, 3).'/migrations/Version20261222102500.php';
        require_once $file;
        $class = 'DoctrineMigrations\\'.basename($file, '.php');
        /** @var AbstractMigration $migration */
        $migration = new $class($connection, new NullLogger());
        $migration->{$direction}(new Schema());
        foreach ($migration->getSql() as $query) {
            $connection->executeStatement($query->getStatement(), array_values($query->getParameters()));
        }
    }
}
