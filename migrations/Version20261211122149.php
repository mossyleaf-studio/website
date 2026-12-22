<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261211122149 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Cart reservations, the cart of an order, declined orders past their time expire';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('CREATE TABLE shop_reservation (id UUID NOT NULL, cart VARCHAR(32) NOT NULL, sku VARCHAR(320) NOT NULL, quantity INT NOT NULL, expires_at TIMESTAMP(0) WITHOUT TIME ZONE NOT NULL, PRIMARY KEY (id))');
        $this->addSql('CREATE UNIQUE INDEX UNIQ_90BFBF45BA388B7F9038C4 ON shop_reservation (cart, sku)');
        $this->addSql('ALTER TABLE shop_order ADD cart VARCHAR(32) DEFAULT NULL');
        $this->addSql("UPDATE shop_order SET status = 'expired' WHERE status = 'failed' AND expires_at <= (NOW() AT TIME ZONE 'UTC')");
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE shop_reservation');
        $this->addSql('ALTER TABLE shop_order DROP cart');
    }
}
