<?php

declare(strict_types=1);

namespace App\Catalogue\Application\ReorderCollections;

use App\Catalogue\Application\CollectionView;
use App\Catalogue\Domain\Collection;
use App\Catalogue\Domain\CollectionRepository;
use App\Shared\Application\Transaction;
use App\Shared\Domain\Ordering;

final readonly class ReorderCollectionsHandler
{
    public function __construct(
        private CollectionRepository $collections,
        private Transaction $transaction,
    ) {
    }

    /** @return list<CollectionView> */
    public function __invoke(ReorderCollections $command): array
    {
        $collections = $this->collections->all();
        Ordering::apply($collections, $command->ids);
        $this->transaction->commit();

        usort($collections, static fn (Collection $a, Collection $b): int => $a->position() <=> $b->position());

        return CollectionView::list($collections, $this->collections->productsOnSale());
    }
}
