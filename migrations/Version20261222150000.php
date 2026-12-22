<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261222150000 extends AbstractMigration
{
    private const int SNAPSHOT_FLAGS = \JSON_HEX_TAG | \JSON_HEX_AMP | \JSON_HEX_APOS | \JSON_HEX_QUOT | \JSON_UNESCAPED_UNICODE | \JSON_UNESCAPED_SLASHES | \JSON_PRESERVE_ZERO_FRACTION | \JSON_THROW_ON_ERROR;

    public function getDescription(): string
    {
        return 'The privacy page moves to /legal/privacy-policy, in the draft and in the published shop';
    }

    public function up(Schema $schema): void
    {
        $this->rename('privacy', 'privacy-policy');
    }

    public function down(Schema $schema): void
    {
        $this->rename('privacy-policy', 'privacy');
    }

    private function rename(string $from, string $to): void
    {
        $this->addSql('UPDATE legal_page SET kind = ? WHERE kind = ?', [$to, $from]);

        foreach ($this->connection->fetchAllAssociative('SELECT id, shop_content FROM published_site WHERE shop_content IS NOT NULL') as ['id' => $id, 'shop_content' => $content]) {
            $shop = json_decode((string) $content, false, flags: \JSON_THROW_ON_ERROR);
            foreach ($shop->legal ?? [] as $page) {
                $page->kind = $from === $page->kind ? $to : $page->kind;
            }
            $this->addSql('UPDATE published_site SET shop_content = ? WHERE id = ?', [json_encode($shop, self::SNAPSHOT_FLAGS), $id]);
        }
    }
}
