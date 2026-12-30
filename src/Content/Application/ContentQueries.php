<?php

declare(strict_types=1);

namespace App\Content\Application;

use App\Content\Domain\ArtworkRepository;
use App\Content\Domain\LegalPageRepository;
use App\Content\Domain\LinkRepository;
use App\Content\Domain\SiteTextRepository;

final readonly class ContentQueries
{
    public function __construct(
        private SiteTextRepository $texts,
        private LinkRepository $links,
        private ArtworkRepository $artworks,
        private LegalPageRepository $legalPages,
    ) {
    }

    public function texts(): SiteTextView
    {
        return SiteTextView::of($this->texts->current());
    }

    /** @return list<DraftLinkView> */
    public function links(): array
    {
        return DraftLinkView::list($this->links->all());
    }

    /** @return list<DraftArtworkView> */
    public function artworks(): array
    {
        return DraftArtworkView::list($this->artworks->all());
    }

    /** @return list<LegalPageView> */
    public function legalPages(): array
    {
        return array_map(LegalPageView::of(...), $this->legalPages->all());
    }
}
