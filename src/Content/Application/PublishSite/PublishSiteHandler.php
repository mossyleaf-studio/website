<?php

declare(strict_types=1);

namespace App\Content\Application\PublishSite;

use App\Content\Application\ContentQueries;
use App\Content\Application\DraftFiles;
use App\Content\Application\PublicationView;
use App\Content\Application\ShopReadiness;
use App\Content\Application\SiteSnapshots;
use App\Content\Domain\Exception\ShopNotReady;
use App\Content\Domain\PublicPage;
use App\Content\Domain\PublishedSite;
use App\Content\Domain\PublishedSiteRepository;
use App\Identity\Application\CurrentUser;
use App\Shared\Application\Media\MediaSweeper;
use Psr\Clock\ClockInterface;

final readonly class PublishSiteHandler
{
    public function __construct(
        private ContentQueries $queries,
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
