<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;
use Symfony\Component\String\Slugger\AsciiSlugger;
use Symfony\Component\Uid\Ulid;

final class Version20261222102500 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Categories and collections store their address; categories take the mossytrunk id and may share a name';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('DROP INDEX UNIQ_64C19C15E237E06');
        $this->addSql('ALTER TABLE category ADD source_id UUID DEFAULT NULL');
        $this->addSql('CREATE UNIQUE INDEX UNIQ_64C19C1953C1C61 ON category (source_id)');

        foreach (['category' => 'UNIQ_64C19C1989D9B62', 'collection' => 'UNIQ_FC4D6532989D9B62'] as $table => $index) {
            $this->addSql("ALTER TABLE {$table} ADD slug TEXT DEFAULT NULL");
            foreach ($this->addresses($table) as $id => $slug) {
                $this->addSql("UPDATE {$table} SET slug = ? WHERE id = ?", [$slug, $id]);
            }
            $this->addSql("ALTER TABLE {$table} ALTER slug SET NOT NULL");
            $this->addSql("CREATE UNIQUE INDEX {$index} ON {$table} (slug)");
        }
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE collection DROP slug');
        $this->addSql('ALTER TABLE category DROP slug');
        $this->addSql('ALTER TABLE category DROP source_id');
        $this->addSql('CREATE UNIQUE INDEX UNIQ_64C19C15E237E06 ON category (name)');
    }

    /** @return array<string, string> */
    private function addresses(string $table): array
    {
        $slugger = new AsciiSlugger();
        $addresses = [];
        foreach ($this->connection->fetchAllAssociative("SELECT id, name FROM {$table} ORDER BY id") as $row) {
            ['id' => $id, 'name' => $name] = $row;
            $slug = $slugger->slug((string) $name, '-', 'fr')->lower()->toString();
            $addresses[(string) $id] = '' === $slug || \in_array($slug, $addresses, true) ? strtolower((string) Ulid::fromString((string) $id)) : $slug;
        }

        return $addresses;
    }
}
