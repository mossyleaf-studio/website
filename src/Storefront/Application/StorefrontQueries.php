<?php

declare(strict_types=1);

namespace App\Storefront\Application;

use App\Content\Domain\ArtworkRepository;
use App\Content\Domain\LegalPageRepository;
use App\Content\Domain\LinkRepository;
use App\Content\Domain\SiteTextRepository;
use App\Shared\Application\Media\ImageStorage;
use App\Storefront\Domain\PublishedSiteRepository;

final readonly class StorefrontQueries
{
    public function __construct(
        private SiteTextRepository $texts,
        private LinkRepository $links,
        private ArtworkRepository $artworks,
        private PublishedSiteRepository $published,
        private SiteSnapshots $snapshots,
        private LegalPageRepository $legalPages,
    ) {
    }

    public function site(): SiteView
    {
        return SiteView::of($this->texts->current(), $this->links->all(), $this->artworks->all());
    }

    public function draft(): PublicSnapshot
    {
        return new PublicSnapshot($this->snapshots->encode($this->site()));
    }

    public function public(): PublicSnapshot
    {
        $site = $this->published->current();

        return null === $site ? $this->draft() : new PublicSnapshot($site->content(), $site->publishedAt());
    }

    public function publicLogoFile(): ?string
    {
        $logo = $this->snapshots->decodeNote($this->public()->content)['logo'] ?? null;
        $url = \is_array($logo) ? ($logo['url'] ?? null) : null;

        return \is_string($url) && str_starts_with($url, ImageStorage::URL_PREFIX) ? substr($url, \strlen(ImageStorage::URL_PREFIX)) : null;
    }

    public function shopIsOpen(): bool
    {
        return $this->published->current()?->opensShop() ?? false;
    }

    public function shop(bool $draft): ShopContentView
    {
        if ($draft) {
            return ShopContentView::of($this->texts->current(), $this->links->all(), $this->artworks->all(), $this->legalPages->all());
        }
        $frozen = $this->published->current()?->shopContent();

        return null === $frozen ? new ShopContentView() : $this->snapshots->decodeShop($frozen);
    }

    public function publication(): PublicationView
    {
        return PublicationView::of($this->published->current(), $this->snapshots->encode($this->site()), $this->snapshots->encodeShop($this->shop(true)));
    }
}
