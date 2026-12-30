<?php

declare(strict_types=1);

namespace App\Content\Application\DeleteArtwork;

use App\Content\Domain\ArtworkRepository;
use App\Shared\Application\Media\MediaSweeper;
use App\Shared\Application\Transaction;

final readonly class DeleteArtworkHandler
{
    public function __construct(
        private ArtworkRepository $artworks,
        private MediaSweeper $media,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(DeleteArtwork $command): void
    {
        $this->artworks->remove($this->artworks->get($command->id));
        $this->transaction->commit();
        $this->media->sweep();
    }
}
