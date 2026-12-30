<?php

declare(strict_types=1);

namespace App\Content\Application;

use App\Content\Domain\Artwork;
use App\Content\Domain\ArtworkRepository;
use App\Content\Domain\FontRole;
use App\Content\Domain\SiteTextRepository;
use App\Shared\Application\Media\FilesInUse;

final readonly class DraftFiles implements FilesInUse
{
    public function __construct(
        private ArtworkRepository $artworks,
        private SiteTextRepository $texts,
    ) {
    }

    public function files(): array
    {
        $text = $this->texts->current();

        return array_values(array_filter([
            ...array_map(static fn (Artwork $artwork): string => $artwork->file(), $this->artworks->all()),
            $text->logo()?->file,
            ...array_map(static fn (FontRole $role): ?string => $text->font($role)?->file, FontRole::cases()),
        ], static fn (?string $file): bool => null !== $file));
    }
}
