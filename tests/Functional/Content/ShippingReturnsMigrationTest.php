<?php

declare(strict_types=1);

namespace App\Tests\Functional\Content;

use App\Tests\Support\Json;
use App\Tests\Support\SignsInClient;
use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Log\NullLogger;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

final class ShippingReturnsMigrationTest extends WebTestCase
{
    use SignsInClient;

    public function testThePublishedShopLosesThePageAndNothingElseAndAWrittenDraftTextIsKept(): void
    {
        $client = self::signedInClient();
        $client->jsonRequest('PUT', '/api/admin/legal-pages/terms', ['text' => 'Pay "first" & <b>smile</b>/é', 'textFr' => '']);
        $client->jsonRequest('POST', '/api/admin/publication', ['page' => 'note']);
        self::assertResponseIsSuccessful();
        $connection = self::getContainer()->get(EntityManagerInterface::class)->getConnection();
        $published = $connection->fetchOne('SELECT shop_content FROM published_site');
        self::assertIsString($published);
        $before = substr($published, 0, -2).',{"kind":"shipping-returns","text":{"en":"Old","fr":"Old"},"updatedAt":null}]}';
        self::assertCount(4, Json::array(Json::decode($before), 'legal'));
        $connection->executeStatement('UPDATE published_site SET shop_content = ?', [$before]);
        $connection->executeStatement("INSERT INTO legal_page (kind, text_en, text_fr) VALUES ('shipping-returns', 'Written', '') ON CONFLICT (kind) DO UPDATE SET text_en = 'Written'");

        $file = \dirname(__DIR__, 3).'/migrations/Version20261218150000.php';
        require_once $file;
        $class = 'DoctrineMigrations\\'.basename($file, '.php');
        /** @var AbstractMigration $migration */
        $migration = new $class($connection, new NullLogger());
        $migration->up(new Schema());
        foreach ($migration->getSql() as $query) {
            $connection->executeStatement($query->getStatement(), array_values($query->getParameters()));
        }

        self::assertSame($published, $connection->fetchOne('SELECT shop_content FROM published_site'));
        self::assertSame('Written', $connection->fetchOne("SELECT text_en FROM legal_page WHERE kind = 'shipping-returns'"));
    }
}
