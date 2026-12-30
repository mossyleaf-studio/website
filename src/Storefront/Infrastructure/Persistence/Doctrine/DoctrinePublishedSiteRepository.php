<?php

declare(strict_types=1);

namespace App\Storefront\Infrastructure\Persistence\Doctrine;

use App\Storefront\Domain\PublishedSite;
use App\Storefront\Domain\PublishedSiteRepository;
use Doctrine\ORM\EntityManagerInterface;
use Doctrine\ORM\Query;

final readonly class DoctrinePublishedSiteRepository implements PublishedSiteRepository
{
    public function __construct(private EntityManagerInterface $entityManager)
    {
    }

    public function current(): ?PublishedSite
    {
        $query = $this->entityManager->getRepository(PublishedSite::class)->createQueryBuilder('s')->getQuery();

        /** @var PublishedSite|null $site */
        $site = $query->setHint(Query::HINT_REFRESH, true)->getOneOrNullResult();

        return $site;
    }

    public function add(PublishedSite $site): void
    {
        $this->entityManager->persist($site);
    }
}
