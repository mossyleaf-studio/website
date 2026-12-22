<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261222090000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Id MossyTrunk gave the product of each order line';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE shop_order_line ADD product_id UUID DEFAULT NULL');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE shop_order_line DROP product_id');
    }
}
