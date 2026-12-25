<?php

declare(strict_types=1);

namespace App\Application\Content\UploadArtwork;

use App\Application\Content\ArtworkStorage;
use App\Application\Content\DraftArtworkView;
use App\Application\Content\ImageResizer;
use App\Application\Content\MediaSweeper;
use App\Domain\Content\Artwork;
use App\Domain\Content\ArtworkRepository;
use Psr\Clock\ClockInterface;
use Symfony\Component\Uid\Ulid;

final readonly class UploadArtworkHandler
{
    public function __construct(
        private ArtworkRepository $artworks,
        private ImageResizer $resizer,
        private ArtworkStorage $storage,
        private ClockInterface $clock,
        private MediaSweeper $media,
    ) {
    }

    public function __invoke(UploadArtwork $command): DraftArtworkView
    {
        $image = $this->resizer->resize($command->path);
        $id = new Ulid();

        return $this->media->whileStoring(function () use ($command, $id, $image): DraftArtworkView {
            $artwork = Artwork::upload($id, $this->storage->store($id, $image), $image->width, $image->height, $command->alt, $this->artworks->nextPosition(), $this->clock->now());
            $this->artworks->add($artwork);

            return DraftArtworkView::of($artwork);
        });
    }
}
