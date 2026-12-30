<?php

declare(strict_types=1);

namespace App\Catalogue\Application\HideCollection;

use App\Catalogue\Application\CollectionView;
use App\Catalogue\Domain\CollectionRepository;
use App\Shared\Application\Transaction;

final readonly class HideCollectionHandler
{
    public function __construct(
        private CollectionRepository $collections,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(HideCollection $command): CollectionView
    {
        $collection = $this->collections->get($command->id);
        $collection->hide();
        $this->transaction->commit();

        return CollectionView::of($collection, $this->collections->productsOnSale());
    }
}
