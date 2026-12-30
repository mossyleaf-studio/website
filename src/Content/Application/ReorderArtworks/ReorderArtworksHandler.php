<?php

declare(strict_types=1);

namespace App\Content\Application\ReorderArtworks;

use App\Content\Application\DraftArtworkView;
use App\Content\Domain\Artwork;
use App\Content\Domain\ArtworkRepository;
use App\Shared\Application\Transaction;
use App\Shared\Domain\Ordering;

final readonly class ReorderArtworksHandler
{
    public function __construct(
        private ArtworkRepository $artworks,
        private Transaction $transaction,
    ) {
    }

    /** @return list<DraftArtworkView> */
    public function __invoke(ReorderArtworks $command): array
    {
        $artworks = $this->artworks->all();
        Ordering::apply($artworks, $command->ids);
        $this->transaction->commit();

        usort($artworks, static fn (Artwork $a, Artwork $b): int => $a->position() <=> $b->position());

        return DraftArtworkView::list($artworks);
    }
}
