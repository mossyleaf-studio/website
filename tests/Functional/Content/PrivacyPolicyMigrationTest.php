<?php

declare(strict_types=1);

namespace App\Tests\Functional\Content;

use App\Tests\Support\SignsInClient;
use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Log\NullLogger;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

final class PrivacyPolicyMigrationTest extends WebTestCase
{
    use SignsInClient;

    public function testTheWrittenTextFollowsTheNewAddressInTheDraftAndInThePublishedShop(): void
    {
        $client = self::signedInClient();
        $client->jsonRequest('PUT', '/api/admin/legal-pages/privacy-policy', ['text' => 'No "tracker" & <b>é</b>/privacy', 'textFr' => '']);
        $client->jsonRequest('POST', '/api/admin/publication', ['page' => 'note']);
        self::assertResponseIsSuccessful();
        $connection = self::getContainer()->get(EntityManagerInterface::class)->getConnection();
        $published = $connection->fetchOne('SELECT shop_content FROM published_site');
        self::assertIsString($published);
        $before = str_replace('"kind":"privacy-policy"', '"kind":"privacy"', $published, $renamed);
        self::assertSame(1, $renamed);
        $connection->executeStatement('UPDATE published_site SET shop_content = ?', [$before]);
        $connection->executeStatement("DELETE FROM legal_page WHERE kind = 'privacy'");
        $connection->executeStatement("UPDATE legal_page SET kind = 'privacy' WHERE kind = 'privacy-policy'");

        $file = \dirname(__DIR__, 3).'/migrations/Version20261222150000.php';
        require_once $file;
        $class = 'DoctrineMigrations\\'.basename($file, '.php');
        /** @var AbstractMigration $migration */
        $migration = new $class($connection, new NullLogger());
        $migration->up(new Schema());
        foreach ($migration->getSql() as $query) {
            $connection->executeStatement($query->getStatement(), array_values($query->getParameters()));
        }

        self::assertSame($published, $connection->fetchOne('SELECT shop_content FROM published_site'));
        self::assertSame('No "tracker" & <b>é</b>/privacy', $connection->fetchOne("SELECT text_en FROM legal_page WHERE kind = 'privacy-policy'"));
        self::assertSame(0, $connection->fetchOne("SELECT COUNT(*) FROM legal_page WHERE kind = 'privacy'"));
    }
}
