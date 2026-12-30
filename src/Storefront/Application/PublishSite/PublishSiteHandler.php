<?php

declare(strict_types=1);

namespace App\Storefront\Application\PublishSite;

use App\Content\Application\DraftFiles;
use App\Identity\Application\CurrentUser;
use App\Shared\Application\Media\MediaSweeper;
use App\Storefront\Application\PublicationView;
use App\Storefront\Application\ShopReadiness;
use App\Storefront\Application\SiteSnapshots;
use App\Storefront\Application\StorefrontQueries;
use App\Storefront\Domain\Exception\ShopNotReady;
use App\Storefront\Domain\PublicPage;
use App\Storefront\Domain\PublishedSite;
use App\Storefront\Domain\PublishedSiteRepository;
use Psr\Clock\ClockInterface;

final readonly class PublishSiteHandler
{
    public function __construct(
        private StorefrontQueries $queries,
        private SiteSnapshots $snapshots,
        private PublishedSiteRepository $published,
        private MediaSweeper $media,
        private DraftFiles $draft,
        private CurrentUser $currentUser,
        private ClockInterface $clock,
        private ShopReadiness $readiness,
    ) {
    }

    public function __invoke(PublishSite $command): PublicationView
    {
        if (PublicPage::Full === $command->page) {
            $blockers = $this->readiness->check()->blockers();
            if ([] !== $blockers) {
                throw new ShopNotReady($blockers);
            }
        }

        $this->media->whileStoring(function () use ($command): void {
            $files = $this->draft->files();
            $content = $this->snapshots->encode($this->queries->site());
            $shopContent = $this->snapshots->encodeShop($this->queries->shop(true));
            $by = $this->currentUser->get()->displayName();
            $now = $this->clock->now();

            $site = $this->published->current();
            if (null === $site) {
                $this->published->add(PublishedSite::first($content, $shopContent, $files, $command->page, $by, $now));
            } else {
                $site->replace($content, $shopContent, $files, $command->page, $by, $now);
            }
        });
        $this->media->sweep();

        return $this->queries->publication();
    }
}
