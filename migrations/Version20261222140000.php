<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261222140000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Conventions from MossyTrunk events and their visibility';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE convention ADD source_id UUID DEFAULT NULL');
        $this->addSql('ALTER TABLE convention ADD shown BOOLEAN DEFAULT TRUE NOT NULL');
        $this->addSql('ALTER TABLE convention ALTER shown DROP DEFAULT');
        $this->addSql('CREATE UNIQUE INDEX UNIQ_8556657E953C1C61 ON convention (source_id)');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP INDEX UNIQ_8556657E953C1C61');
        $this->addSql('ALTER TABLE convention DROP source_id');
        $this->addSql('ALTER TABLE convention DROP shown');
    }
}
