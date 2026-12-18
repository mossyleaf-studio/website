<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261218150000 extends AbstractMigration
{
    private const int SNAPSHOT_FLAGS = \JSON_HEX_TAG | \JSON_HEX_AMP | \JSON_HEX_APOS | \JSON_HEX_QUOT | \JSON_UNESCAPED_UNICODE | \JSON_UNESCAPED_SLASHES | \JSON_PRESERVE_ZERO_FRACTION | \JSON_THROW_ON_ERROR;

    public function getDescription(): string
    {
        return 'The shipping and returns page leaves the published shop; its draft row goes only when empty, so no written text is lost';
    }

    public function up(Schema $schema): void
    {
        $this->addSql("DELETE FROM legal_page WHERE kind = 'shipping-returns' AND text_en = '' AND text_fr = ''");

        foreach ($this->connection->fetchAllAssociative('SELECT id, shop_content FROM published_site WHERE shop_content IS NOT NULL') as ['id' => $id, 'shop_content' => $content]) {
            $shop = json_decode((string) $content, false, flags: \JSON_THROW_ON_ERROR);
            $shop->legal = array_values(array_filter($shop->legal ?? [], static fn (object $page): bool => 'shipping-returns' !== $page->kind));
            $this->addSql('UPDATE published_site SET shop_content = ? WHERE id = ?', [json_encode($shop, self::SNAPSHOT_FLAGS), $id]);
        }
    }

    public function down(Schema $schema): void
    {
        $this->addSql("INSERT INTO legal_page (kind, text_en, text_fr) VALUES ('shipping-returns', '', '') ON CONFLICT DO NOTHING");
    }
}
