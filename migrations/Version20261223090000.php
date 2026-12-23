<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261223090000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'A product variant may carry its format and its option';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE product_variant ADD format VARCHAR(255) DEFAULT NULL');
        $this->addSql('ALTER TABLE product_variant ADD option VARCHAR(255) DEFAULT NULL');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE product_variant DROP format');
        $this->addSql('ALTER TABLE product_variant DROP option');
    }
}
