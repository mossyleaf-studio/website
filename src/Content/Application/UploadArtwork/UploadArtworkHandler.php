<?php

declare(strict_types=1);

namespace App\Content\Application\UploadArtwork;

use App\Content\Application\DraftArtworkView;
use App\Content\Domain\Artwork;
use App\Content\Domain\ArtworkRepository;
use App\Shared\Application\Media\ImageResizer;
use App\Shared\Application\Media\ImageStorage;
use App\Shared\Application\Media\MediaSweeper;
use Psr\Clock\ClockInterface;
use Symfony\Component\Uid\Ulid;

final readonly class UploadArtworkHandler
{
    public function __construct(
        private ArtworkRepository $artworks,
        private ImageResizer $resizer,
        private ImageStorage $storage,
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
