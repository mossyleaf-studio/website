<?php

declare(strict_types=1);

namespace App\Catalogue\Application\ShowCollection;

use App\Catalogue\Application\CollectionView;
use App\Catalogue\Domain\CollectionRepository;
use App\Shared\Application\Transaction;

final readonly class ShowCollectionHandler
{
    public function __construct(
        private CollectionRepository $collections,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(ShowCollection $command): CollectionView
    {
        $collection = $this->collections->get($command->id);
        $collection->show();
        $this->transaction->commit();

        return CollectionView::of($collection, $this->collections->productsOnSale());
    }
}
