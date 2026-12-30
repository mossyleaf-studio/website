<?php

declare(strict_types=1);

namespace App\Content\Infrastructure\Persistence\Doctrine;

use App\Content\Domain\SiteText;
use App\Content\Domain\SiteTextRepository;
use Doctrine\ORM\EntityManagerInterface;
use Doctrine\ORM\Query;

final readonly class DoctrineSiteTextRepository implements SiteTextRepository
{
    public function __construct(private EntityManagerInterface $entityManager)
    {
    }

    public function current(): SiteText
    {
        $query = $this->entityManager->getRepository(SiteText::class)->createQueryBuilder('t')->getQuery();

        /** @var SiteText|null $text */
        $text = $query->setHint(Query::HINT_REFRESH, true)->getOneOrNullResult();

        return $text ?? SiteText::initial();
    }

    public function save(SiteText $text): void
    {
        $this->entityManager->persist($text);
    }
}
