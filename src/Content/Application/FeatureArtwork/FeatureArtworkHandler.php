<?php

declare(strict_types=1);

namespace App\Content\Application\FeatureArtwork;

use App\Content\Application\DraftArtworkView;
use App\Content\Domain\ArtworkRepository;
use App\Shared\Application\Transaction;

final readonly class FeatureArtworkHandler
{
    public function __construct(
        private ArtworkRepository $artworks,
        private Transaction $transaction,
    ) {
    }

    /** @return list<DraftArtworkView> */
    public function __invoke(FeatureArtwork $command): array
    {
        $artwork = $this->artworks->get($command->id);
        $this->artworks->featured()?->unfeature();
        $artwork->feature();
        $this->transaction->commit();

        return DraftArtworkView::list($this->artworks->all());
    }
}
