<?php

declare(strict_types=1);

namespace App\Content\Application\UnfeatureArtwork;

use App\Content\Application\DraftArtworkView;
use App\Content\Domain\ArtworkRepository;
use App\Shared\Application\Transaction;

final readonly class UnfeatureArtworkHandler
{
    public function __construct(
        private ArtworkRepository $artworks,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(UnfeatureArtwork $command): DraftArtworkView
    {
        $artwork = $this->artworks->get($command->id);
        $artwork->unfeature();
        $this->transaction->commit();

        return DraftArtworkView::of($artwork);
    }
}
