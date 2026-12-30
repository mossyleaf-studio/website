<?php

declare(strict_types=1);

namespace App\Content\Application\RemoveLogo;

use App\Content\Application\SiteTextView;
use App\Content\Domain\SiteTextRepository;
use App\Shared\Application\Media\MediaSweeper;
use App\Shared\Application\Transaction;

final readonly class RemoveLogoHandler
{
    public function __construct(
        private SiteTextRepository $texts,
        private MediaSweeper $media,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(RemoveLogo $command): SiteTextView
    {
        $text = $this->texts->current();
        $text->removeLogo();
        $this->texts->save($text);
        $this->transaction->commit();
        $this->media->sweep();

        return SiteTextView::of($text);
    }
}
