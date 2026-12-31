<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261231100000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'A product has facts written by the studio';
    }

    public function up(Schema $schema): void
    {
        $this->addSql("ALTER TABLE product ADD facts_en TEXT DEFAULT '' NOT NULL, ADD facts_fr TEXT DEFAULT '' NOT NULL");
        $this->addSql('ALTER TABLE product ALTER facts_en DROP DEFAULT, ALTER facts_fr DROP DEFAULT');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE product DROP facts_en, DROP facts_fr');
    }
}
