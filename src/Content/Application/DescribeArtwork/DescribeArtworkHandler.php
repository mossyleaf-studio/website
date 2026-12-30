<?php

declare(strict_types=1);

namespace App\Content\Application\DescribeArtwork;

use App\Content\Application\DraftArtworkView;
use App\Content\Domain\ArtworkRepository;
use App\Shared\Application\Transaction;

final readonly class DescribeArtworkHandler
{
    public function __construct(
        private ArtworkRepository $artworks,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(DescribeArtwork $command): DraftArtworkView
    {
        $artwork = $this->artworks->get($command->id);
        $artwork->describe($command->alt, $command->altFr);
        $this->transaction->commit();

        return DraftArtworkView::of($artwork);
    }
}
