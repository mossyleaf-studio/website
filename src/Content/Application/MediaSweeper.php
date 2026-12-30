<?php

declare(strict_types=1);

namespace App\Content\Application;

use App\Catalogue\Domain\ProductRepository;
use App\Content\Domain\Artwork;
use App\Content\Domain\ArtworkRepository;
use App\Content\Domain\FontRole;
use App\Content\Domain\PublishedSiteRepository;
use App\Content\Domain\SiteTextRepository;
use App\Shared\Application\AtomicChange;

final readonly class MediaSweeper
{
    public function __construct(
        private ArtworkRepository $artworks,
        private SiteTextRepository $texts,
        private PublishedSiteRepository $published,
        private ArtworkStorage $storage,
        private FontStorage $fonts,
        private ProductRepository $products,
        private AtomicChange $atomicChange,
    ) {
    }

    /** @return list<string> */
    public function draftFiles(): array
    {
        $text = $this->texts->current();

        return array_values(array_filter([
            ...array_map(static fn (Artwork $artwork): string => $artwork->file(), $this->artworks->all()),
            $text->logo()?->file,
            ...array_map(static fn (FontRole $role): ?string => $text->font($role)?->file, FontRole::cases()),
        ], static fn (?string $file): bool => null !== $file));
    }

    /**
     * @template T
     *
     * @param callable(): T $store
     *
     * @return T
     */
    public function whileStoring(callable $store): mixed
    {
        return $this->atomicChange->apply(function () use ($store): mixed {
            $this->products->lock();

            return $store();
        });
    }

    public function sweep(): void
    {
        $this->whileStoring($this->deleteUnused(...));
    }

    private function deleteUnused(): void
    {
        $kept = [...$this->draftFiles(), ...($this->published->current()?->files() ?? []), ...$this->products->photoFiles()];

        foreach (array_diff($this->storage->files(), $kept) as $file) {
            $this->storage->delete($file);
        }
        foreach (array_diff($this->fonts->files(), $kept) as $file) {
            $this->fonts->delete($file);
        }
    }
}
