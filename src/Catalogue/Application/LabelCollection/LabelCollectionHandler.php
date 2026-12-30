<?php

declare(strict_types=1);

namespace App\Catalogue\Application\LabelCollection;

use App\Catalogue\Application\CollectionView;
use App\Catalogue\Domain\CollectionRepository;
use App\Shared\Application\Transaction;
use App\Shared\Domain\Translation;

final readonly class LabelCollectionHandler
{
    public function __construct(
        private CollectionRepository $collections,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(LabelCollection $command): CollectionView
    {
        $collection = $this->collections->get($command->id);
        $collection->relabel(Translation::of($command->label, $command->labelFr));
        $this->transaction->commit();

        return CollectionView::of($collection, $this->collections->productsOnSale());
    }
}
